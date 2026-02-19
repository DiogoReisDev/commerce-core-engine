from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, Query, Body, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import mercadopago
import csv
import io
import hmac
import hashlib
import base64
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 30  # 30 days

security = HTTPBearer()

# Create the main app
app = FastAPI(title="SneakerVault Pro API")
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    created_at: str

class AddressCreate(BaseModel):
    street: str
    number: str
    complement: Optional[str] = None
    neighborhood: str
    city: str
    state: str
    zip_code: str
    country: str = "Brazil"

class ProductVariantCreate(BaseModel):
    size: str
    color: str
    sku: str
    stock: int
    price_modifier: float = 0.0

class ProductCreate(BaseModel):
    name: str
    description: str
    brand: str
    category_id: str
    base_price: float
    images: List[str]
    variants: List[ProductVariantCreate]
    is_new_release: bool = False
    weight: float = 0.5  # kg

class ProductFilter(BaseModel):
    brand: Optional[str] = None
    category_id: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    size: Optional[str] = None
    color: Optional[str] = None
    is_new_release: Optional[bool] = None
    search: Optional[str] = None

class CartItemAdd(BaseModel):
    product_id: str
    variant_id: str
    quantity: int = 1

class CheckoutRequest(BaseModel):
    address_id: str
    coupon_code: Optional[str] = None
    shipping_method_id: str

class CouponCreate(BaseModel):
    code: str
    discount_type: str  # percentage or fixed
    discount_value: float
    min_purchase: float = 0.0
    max_uses: Optional[int] = None
    expires_at: Optional[datetime] = None

class ReviewCreate(BaseModel):
    product_id: str
    rating: int  # 1-5
    comment: str

class CategoryCreate(BaseModel):
    name: str
    slug: str
    image: Optional[str] = None

class ShippingCalculateRequest(BaseModel):
    zip_code: str
    items: List[Dict[str, Any]]

class StoreSettingsUpdate(BaseModel):
    melhor_envio_token: Optional[str] = None
    melhor_envio_enabled: Optional[bool] = None
    origin_zip_code: Optional[str] = None
    default_product_height: Optional[float] = None
    default_product_width: Optional[float] = None
    default_product_length: Optional[float] = None

# ============ UTILITIES ============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ============ AUTH ROUTES ============

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "full_name": user_data.full_name,
        "role": "customer",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "addresses": []
    }
    
    await db.users.insert_one(user_doc)
    
    return UserResponse(
        id=user_id,
        email=user_data.email,
        full_name=user_data.full_name,
        role="customer",
        created_at=user_doc["created_at"]
    )

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(user["id"], user["email"], user["role"])
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"]
        }
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user["email"],
        "full_name": user["full_name"],
        "role": user["role"],
        "addresses": user.get("addresses", [])
    }

@api_router.post("/auth/addresses")
async def add_address(address: AddressCreate, user: dict = Depends(get_current_user)):
    address_id = str(uuid.uuid4())
    address_doc = {"id": address_id, **address.model_dump()}
    
    await db.users.update_one(
        {"id": user["id"]},
        {"$push": {"addresses": address_doc}}
    )
    
    return {"id": address_id, **address.model_dump()}

# ============ CATEGORIES ============

@api_router.get("/categories")
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    return categories

@api_router.post("/categories")
async def create_category(category: CategoryCreate, admin: dict = Depends(get_admin_user)):
    category_id = str(uuid.uuid4())
    category_doc = {
        "id": category_id,
        **category.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.categories.insert_one(category_doc)
    return category_doc

# ============ PRODUCTS ============

@api_router.get("/products")
async def get_products(
    brand: Optional[str] = None,
    category_id: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    size: Optional[str] = None,
    color: Optional[str] = None,
    is_new_release: Optional[bool] = None,
    search: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    filter_query = {}
    
    if brand:
        filter_query["brand"] = brand
    if category_id:
        filter_query["category_id"] = category_id
    if is_new_release is not None:
        filter_query["is_new_release"] = is_new_release
    if search:
        filter_query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}}
        ]
    if min_price or max_price:
        filter_query["base_price"] = {}
        if min_price:
            filter_query["base_price"]["$gte"] = min_price
        if max_price:
            filter_query["base_price"]["$lte"] = max_price
    
    products = await db.products.find(filter_query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    # Filter by size and color if specified
    if size or color:
        filtered = []
        for product in products:
            matching_variants = [v for v in product.get("variants", []) 
                               if (not size or v.get("size") == size) and 
                               (not color or v.get("color") == color)]
            if matching_variants:
                filtered.append(product)
        products = filtered
    
    total = await db.products.count_documents(filter_query)
    
    return {"products": products, "total": total}

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Get reviews
    reviews = await db.reviews.find({"product_id": product_id}, {"_id": 0}).to_list(100)
    product["reviews"] = reviews
    
    return product

@api_router.post("/products")
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    product_id = str(uuid.uuid4())
    
    variants_with_ids = []
    for variant in product.variants:
        variant_dict = variant.model_dump()
        variant_dict["id"] = str(uuid.uuid4())
        variants_with_ids.append(variant_dict)
    
    product_doc = {
        "id": product_id,
        "name": product.name,
        "description": product.description,
        "brand": product.brand,
        "category_id": product.category_id,
        "base_price": product.base_price,
        "images": product.images,
        "variants": variants_with_ids,
        "is_new_release": product.is_new_release,
        "weight": product.weight,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.products.insert_one(product_doc)
    
    # Log admin action
    await db.admin_logs.insert_one({
        "id": str(uuid.uuid4()),
        "admin_id": admin["id"],
        "action": "create_product",
        "details": f"Created product: {product.name}",
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return product_doc

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, product: ProductCreate, admin: dict = Depends(get_admin_user)):
    existing = await db.products.find_one({"id": product_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")
    
    variants_with_ids = []
    for variant in product.variants:
        variant_dict = variant.model_dump()
        # Keep existing IDs if updating
        existing_variant = next((v for v in existing.get("variants", []) 
                               if v.get("sku") == variant_dict["sku"]), None)
        variant_dict["id"] = existing_variant["id"] if existing_variant else str(uuid.uuid4())
        variants_with_ids.append(variant_dict)
    
    update_doc = {
        "name": product.name,
        "description": product.description,
        "brand": product.brand,
        "category_id": product.category_id,
        "base_price": product.base_price,
        "images": product.images,
        "variants": variants_with_ids,
        "is_new_release": product.is_new_release,
        "weight": product.weight,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.products.update_one({"id": product_id}, {"$set": update_doc})
    
    return {"id": product_id, **update_doc}

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# ============ CART ============

@api_router.get("/cart")
async def get_cart(user: dict = Depends(get_current_user)):
    cart_items = await db.cart_items.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    # Enrich with product details
    for item in cart_items:
        product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
        if product:
            item["product"] = product
            variant = next((v for v in product["variants"] if v["id"] == item["variant_id"]), None)
            item["variant"] = variant
    
    return cart_items

@api_router.post("/cart")
async def add_to_cart(item: CartItemAdd, user: dict = Depends(get_current_user)):
    # Check if item already in cart
    existing = await db.cart_items.find_one({
        "user_id": user["id"],
        "product_id": item.product_id,
        "variant_id": item.variant_id
    })
    
    if existing:
        # Update quantity
        new_quantity = existing["quantity"] + item.quantity
        await db.cart_items.update_one(
            {"id": existing["id"]},
            {"$set": {"quantity": new_quantity}}
        )
        return {"id": existing["id"], "quantity": new_quantity}
    else:
        # Add new item
        cart_item_id = str(uuid.uuid4())
        cart_doc = {
            "id": cart_item_id,
            "user_id": user["id"],
            "product_id": item.product_id,
            "variant_id": item.variant_id,
            "quantity": item.quantity,
            "added_at": datetime.now(timezone.utc).isoformat()
        }
        await db.cart_items.insert_one(cart_doc)
        return cart_doc

@api_router.put("/cart/{cart_item_id}")
async def update_cart_item(cart_item_id: str, quantity: int, user: dict = Depends(get_current_user)):
    result = await db.cart_items.update_one(
        {"id": cart_item_id, "user_id": user["id"]},
        {"$set": {"quantity": quantity}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return {"message": "Cart updated"}

@api_router.delete("/cart/{cart_item_id}")
async def remove_from_cart(cart_item_id: str, user: dict = Depends(get_current_user)):
    result = await db.cart_items.delete_one({"id": cart_item_id, "user_id": user["id"]})  
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cart item not found")
    return {"message": "Item removed"}

# ============ WISHLIST ============

@api_router.get("/wishlist")
async def get_wishlist(user: dict = Depends(get_current_user)):
    wishlist = await db.wishlist.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    for item in wishlist:
        product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
        item["product"] = product
    
    return wishlist

@api_router.post("/wishlist/{product_id}")
async def add_to_wishlist(product_id: str, user: dict = Depends(get_current_user)):
    existing = await db.wishlist.find_one({"user_id": user["id"], "product_id": product_id})
    if existing:
        return {"message": "Already in wishlist"}
    
    wishlist_id = str(uuid.uuid4())
    doc = {
        "id": wishlist_id,
        "user_id": user["id"],
        "product_id": product_id,
        "added_at": datetime.now(timezone.utc).isoformat()
    }
    await db.wishlist.insert_one(doc)
    return doc

@api_router.delete("/wishlist/{product_id}")
async def remove_from_wishlist(product_id: str, user: dict = Depends(get_current_user)):
    result = await db.wishlist.delete_one({"user_id": user["id"], "product_id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not in wishlist")
    return {"message": "Removed from wishlist"}

# ============ REVIEWS ============

@api_router.post("/reviews")
async def create_review(review: ReviewCreate, user: dict = Depends(get_current_user)):
    # Check if user already reviewed
    existing = await db.reviews.find_one({"user_id": user["id"], "product_id": review.product_id})
    if existing:
        raise HTTPException(status_code=400, detail="You already reviewed this product")
    
    review_id = str(uuid.uuid4())
    review_doc = {
        "id": review_id,
        "user_id": user["id"],
        "user_name": user["full_name"],
        "product_id": review.product_id,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reviews.insert_one(review_doc)
    return review_doc

# ============ SHIPPING ============

@api_router.post("/shipping/calculate")
async def calculate_shipping(request: ShippingCalculateRequest):
    settings = await db.store_settings.find_one({"key": "shipping"}, {"_id": 0})
    
    # If Melhor Envio is configured and enabled
    if settings and settings.get("melhor_envio_enabled") and settings.get("melhor_envio_token"):
        try:
            # Calculate total weight and dimensions
            total_weight = sum(item.get("weight", 0.5) * item.get("quantity", 1) for item in request.items)
            
            # Prepare Melhor Envio request
            melhor_envio_data = {
                "from": {"postal_code": settings.get("origin_zip_code", "01310100")},
                "to": {"postal_code": request.zip_code},
                "package": {
                    "height": settings.get("default_product_height", 10),
                    "width": settings.get("default_product_width", 20),
                    "length": settings.get("default_product_length", 30),
                    "weight": total_weight
                }
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://sandbox.melhorenvio.com.br/api/v2/me/shipment/calculate",
                    json=melhor_envio_data,
                    headers={
                        "Authorization": f"Bearer {settings['melhor_envio_token']}",
                        "Content-Type": "application/json"
                    },
                    timeout=10.0
                )
                
                if response.status_code == 200:
                    return response.json()
        except Exception as e:
            logging.error(f"Melhor Envio error: {str(e)}")
    
    # Fallback to static options
    return [
        {"id": "standard", "name": "Standard Delivery", "price": 15.00, "delivery_time": "5-7 days"},
        {"id": "express", "name": "Express Delivery", "price": 30.00, "delivery_time": "2-3 days"}
    ]

# ============ COUPONS ============

@api_router.post("/coupons/validate")
async def validate_coupon(code: str = Body(..., embed=True)):
    coupon = await db.coupons.find_one({"code": code.upper()}, {"_id": 0})
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code")
    
    if coupon.get("expires_at"):
        expiry = datetime.fromisoformat(coupon["expires_at"])
        if expiry < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Coupon expired")
    
    if coupon.get("max_uses") and coupon.get("times_used", 0) >= coupon["max_uses"]:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")
    
    return coupon

@api_router.get("/coupons")
async def get_coupons(admin: dict = Depends(get_admin_user)):
    coupons = await db.coupons.find({}, {"_id": 0}).to_list(100)
    return coupons

@api_router.post("/coupons")
async def create_coupon(coupon: CouponCreate, admin: dict = Depends(get_admin_user)):
    coupon_id = str(uuid.uuid4())
    coupon_doc = {
        "id": coupon_id,
        "code": coupon.code.upper(),
        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "min_purchase": coupon.min_purchase,
        "max_uses": coupon.max_uses,
        "times_used": 0,
        "expires_at": coupon.expires_at.isoformat() if coupon.expires_at else None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.coupons.insert_one(coupon_doc)
    return coupon_doc

# ============ CHECKOUT & ORDERS ============

@api_router.post("/checkout")
async def create_checkout(checkout_data: CheckoutRequest, user: dict = Depends(get_current_user)):
    # Get cart items
    cart_items = await db.cart_items.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    # Calculate totals
    subtotal = 0.0
    order_items = []
    
    for cart_item in cart_items:
        product = await db.products.find_one({"id": cart_item["product_id"]})
        if not product:
            continue
        
        variant = next((v for v in product["variants"] if v["id"] == cart_item["variant_id"]), None)
        if not variant:
            continue
        
        # Check stock
        if variant["stock"] < cart_item["quantity"]:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product['name']}")
        
        price = product["base_price"] + variant["price_modifier"]
        item_total = price * cart_item["quantity"]
        subtotal += item_total
        
        order_items.append({
            "product_id": product["id"],
            "variant_id": variant["id"],
            "name": product["name"],
            "size": variant["size"],
            "color": variant["color"],
            "price": price,
            "quantity": cart_item["quantity"],
            "total": item_total
        })
    
    # Apply coupon
    discount = 0.0
    if checkout_data.coupon_code:
        coupon = await db.coupons.find_one({"code": checkout_data.coupon_code.upper()})
        if coupon and subtotal >= coupon.get("min_purchase", 0):
            if coupon["discount_type"] == "percentage":
                discount = subtotal * (coupon["discount_value"] / 100)
            else:
                discount = coupon["discount_value"]
            
            # Update coupon usage
            await db.coupons.update_one(
                {"id": coupon["id"]},
                {"$inc": {"times_used": 1}}
            )
    
    # Shipping
    shipping_cost = 15.00  # Default, should be calculated
    
    total = subtotal - discount + shipping_cost
    
    # Create order
    order_id = str(uuid.uuid4())
    order_doc = {
        "id": order_id,
        "user_id": user["id"],
        "items": order_items,
        "subtotal": subtotal,
        "discount": discount,
        "shipping_cost": shipping_cost,
        "total": total,
        "status": "pending",
        "payment_status": "pending",
        "address_id": checkout_data.address_id,
        "shipping_method_id": checkout_data.shipping_method_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.orders.insert_one(order_doc)
    
    return {"order_id": order_id, "total": total}

@api_router.get("/orders")
async def get_orders(user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# ============ MERCADO PAGO ============

@api_router.post("/payments/mercadopago/create-preference")
async def create_mercadopago_preference(order_id: str = Body(..., embed=True), user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Get Mercado Pago credentials
    mp_token = os.environ.get('MERCADO_PAGO_ACCESS_TOKEN')
    if not mp_token:
        raise HTTPException(status_code=500, detail="Payment gateway not configured")
    
    sdk = mercadopago.SDK(mp_token)
    
    # Prepare items
    items = []
    for item in order["items"]:
        items.append({
            "title": item["name"],
            "quantity": item["quantity"],
            "unit_price": float(item["price"]),
            "currency_id": "BRL"
        })
    
    # Create preference
    backend_url = os.environ.get('REACT_APP_BACKEND_URL', 'http://localhost:8001')
    preference_data = {
        "items": items,
        "payer": {
            "email": user["email"],
            "name": user["full_name"]
        },
        "external_reference": order_id,
        "back_urls": {
            "success": f"{backend_url}/payment/success",
            "failure": f"{backend_url}/payment/failure",
            "pending": f"{backend_url}/payment/pending"
        },
        "auto_return": "approved",
        "notification_url": f"{backend_url}/api/payments/mercadopago/webhook"
    }
    
    try:
        result = sdk.preference().create(preference_data)
        
        if result["status"] != 201:
            raise HTTPException(status_code=500, detail="Failed to create payment")
        
        preference_id = result["response"]["id"]
        init_point = result["response"]["init_point"]
        sandbox_init_point = result["response"].get("sandbox_init_point")
        
        # Store payment record
        payment_id = str(uuid.uuid4())
        await db.payments.insert_one({
            "id": payment_id,
            "order_id": order_id,
            "preference_id": preference_id,
            "status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        return {
            "preference_id": preference_id,
            "init_point": sandbox_init_point if sandbox_init_point else init_point,
            "sandbox": bool(sandbox_init_point)
        }
    except Exception as e:
        logging.error(f"Mercado Pago error: {str(e)}")
        raise HTTPException(status_code=500, detail="Payment gateway error")

@api_router.post("/payments/mercadopago/webhook")
async def mercadopago_webhook(request: Request):
    try:
        body = await request.body()
        data = await request.json()
        
        # Process payment notification
        if data.get("type") == "payment":
            payment_id = data.get("data", {}).get("id")
            
            if payment_id:
                mp_token = os.environ.get('MERCADO_PAGO_ACCESS_TOKEN')
                sdk = mercadopago.SDK(mp_token)
                
                payment_info = sdk.payment().get(payment_id)
                
                if payment_info["status"] == 200:
                    payment_data = payment_info["response"]
                    external_reference = payment_data.get("external_reference")
                    payment_status = payment_data.get("status")
                    
                    # Update order
                    if external_reference:
                        status_map = {
                            "approved": "paid",
                            "pending": "pending",
                            "rejected": "cancelled",
                            "cancelled": "cancelled"
                        }
                        
                        new_status = status_map.get(payment_status, "pending")
                        
                        await db.orders.update_one(
                            {"id": external_reference},
                            {"$set": {"payment_status": new_status}}
                        )
                        
                        # If paid, reduce stock
                        if new_status == "paid":
                            order = await db.orders.find_one({"id": external_reference})
                            if order and order.get("payment_status") != "paid":  # Prevent duplicate
                                for item in order["items"]:
                                    await db.products.update_one(
                                        {"id": item["product_id"], "variants.id": item["variant_id"]},
                                        {"$inc": {"variants.$.stock": -item["quantity"]}}
                                    )
                                
                                # Clear cart
                                await db.cart_items.delete_many({"user_id": order["user_id"]})
        
        return {"status": "ok"}
    except Exception as e:
        logging.error(f"Webhook error: {str(e)}")
        return {"status": "error"}

# ============ ADMIN ROUTES ============

@api_router.get("/admin/dashboard")
async def get_dashboard(admin: dict = Depends(get_admin_user)):
    # Total revenue
    paid_orders = await db.orders.find({"payment_status": "paid"}, {"_id": 0}).to_list(10000)
    total_revenue = sum(order["total"] for order in paid_orders)
    
    # Order counts by status
    all_orders = await db.orders.find({}, {"_id": 0}).to_list(10000)
    orders_by_status = {}
    for order in all_orders:
        status = order.get("status", "unknown")
        orders_by_status[status] = orders_by_status.get(status, 0) + 1
    
    # Average order value
    avg_order_value = total_revenue / len(paid_orders) if paid_orders else 0
    
    # Monthly revenue (last 6 months)
    monthly_revenue = {}
    for order in paid_orders:
        created = datetime.fromisoformat(order["created_at"])
        month_key = created.strftime("%Y-%m")
        monthly_revenue[month_key] = monthly_revenue.get(month_key, 0) + order["total"]
    
    # Low stock products
    all_products = await db.products.find({}, {"_id": 0}).to_list(1000)
    low_stock = []
    for product in all_products:
        for variant in product.get("variants", []):
            if variant["stock"] < 5:
                low_stock.append({
                    "product_name": product["name"],
                    "variant": f"{variant['size']} - {variant['color']}",
                    "stock": variant["stock"]
                })
    
    # Best selling products
    product_sales = {}
    for order in paid_orders:
        for item in order["items"]:
            pid = item["product_id"]
            product_sales[pid] = product_sales.get(pid, 0) + item["quantity"]
    
    best_sellers = sorted(product_sales.items(), key=lambda x: x[1], reverse=True)[:5]
    
    return {
        "total_revenue": total_revenue,
        "orders_by_status": orders_by_status,
        "avg_order_value": avg_order_value,
        "monthly_revenue": monthly_revenue,
        "low_stock": low_stock,
        "best_sellers": best_sellers,
        "total_orders": len(all_orders)
    }

@api_router.get("/admin/orders")
async def get_all_orders(admin: dict = Depends(get_admin_user), status: Optional[str] = None):
    query = {"status": status} if status else {}
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return orders

@api_router.put("/admin/orders/{order_id}")
async def update_order_status(order_id: str, status: str = Body(..., embed=True), admin: dict = Depends(get_admin_user)):
    result = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.admin_logs.insert_one({
        "id": str(uuid.uuid4()),
        "admin_id": admin["id"],
        "action": "update_order_status",
        "details": f"Order {order_id} status updated to {status}",
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "Order updated"}

@api_router.post("/admin/products/csv-import")
async def import_products_csv(file: UploadFile = File(...), admin: dict = Depends(get_admin_user)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be CSV")
    
    content = await file.read()
    csv_text = content.decode('utf-8')
    reader = csv.DictReader(io.StringIO(csv_text))
    
    success_count = 0
    error_count = 0
    errors = []
    
    for row in reader:
        try:
            product_id = str(uuid.uuid4())
            variant_id = str(uuid.uuid4())
            
            product_doc = {
                "id": product_id,
                "name": row.get('name'),
                "description": row.get('description', ''),
                "brand": row.get('brand'),
                "category_id": row.get('category_id'),
                "base_price": float(row.get('price', 0)),
                "images": [row.get('image_url', '')] if row.get('image_url') else [],
                "variants": [{
                    "id": variant_id,
                    "size": row.get('size', 'M'),
                    "color": row.get('color', 'Black'),
                    "sku": row.get('sku', f"SKU-{product_id[:8]}"),
                    "stock": int(row.get('stock', 0)),
                    "price_modifier": 0.0
                }],
                "is_new_release": row.get('is_new', '').lower() == 'true',
                "weight": float(row.get('weight', 0.5)),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.products.insert_one(product_doc)
            success_count += 1
        except Exception as e:
            error_count += 1
            errors.append(f"Row error: {str(e)}")
    
    return {
        "success": success_count,
        "errors": error_count,
        "error_details": errors[:10]
    }

@api_router.get("/admin/logs")
async def get_admin_logs(admin: dict = Depends(get_admin_user)):
    logs = await db.admin_logs.find({}, {"_id": 0}).sort("timestamp", -1).limit(100).to_list(100)
    return logs

@api_router.get("/admin/settings")
async def get_settings(admin: dict = Depends(get_admin_user)):
    settings = await db.store_settings.find_one({"key": "shipping"}, {"_id": 0})
    return settings if settings else {}

@api_router.put("/admin/settings")
async def update_settings(settings: StoreSettingsUpdate, admin: dict = Depends(get_admin_user)):
    update_data = {k: v for k, v in settings.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.store_settings.update_one(
        {"key": "shipping"},
        {"$set": update_data},
        upsert=True
    )
    
    return {"message": "Settings updated"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()