# Security Specification — Smart Shop Management & Inventory System

## 1. Data Invariants
1. **Strict Single-Owner Tenant Isolation**: Every shop document sits at `/shops/{shopId}` where `shopId == request.auth.uid` and `data.ownerId == request.auth.uid`. One shop owner can never read, list, create, update, or delete another owner's profile, shop, products, categories, suppliers, sales, sale items, purchases, stock movements, or notifications.
2. **PII Isolation**: User email and phone are isolated in `/users/{userId}/private/{docId}` with access strictly limited to `isVerifiedOwner(userId)`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `shopId`, and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on update must equal `request.time`.
4. **Master Gate Relational Sync**: Every subcollection under `/shops/{shopId}/...` verifies the parent `/shops/$(shopId)` document exists and is owned by `request.auth.uid` via `isShopOwner(shopId)`.
5. **Action-Based Updates & Terminal State Locking**: Sales, sale items, purchases, and stock movements are append-only immutable ledger records (no updates allowed). Product, shop, user, supplier, and notification updates explicitly constrain `affectedKeys().hasOnly(...)` AND pass the full `isValid[Entity]` blueprint validator.
6. **Verified Accounts**: Standard write operations require `request.auth.token.email_verified == true`.
7. **Zero Shadow Fields & Bounded Sizes**: Every string has an explicit `.size()` bound, every ID matches `^[a-zA-Z0-9_\-]+$` (length <= 128), and every create enforces both `hasAll` and `hasOnly`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B reads `/shops/userA/products/prod1`.
2. **Cross-Tenant List**: User B queries `/shops/userA/sales`.
3. **Identity Spoofing on Create**: User A creates `/shops/userA/products/p1` with `ownerId: "userB"`.
4. **Shadow / Ghost Field Injection**: User A creates a product containing `"isAdmin": true` or `"discountOverride": 99`.
5. **Email Spoofing (Unverified)**: User creates a shop with `request.auth.token.email_verified == false`.
6. **ID Poisoning**: Creating a document with a 300-character ID or ID containing spaces/symbols (`"../hack"`).
7. **Immutable Field Mutation**: Updating a product to change `ownerId`, `shopId`, or `createdAt`.
8. **Timestamp Forgery**: Creating a product or sale with client-supplied past/future `createdAt != request.time`.
9. **Value Poisoning on Update**: Updating a product's `quantity` to `-50` or `sellingPrice` to `"free"` or `name` to a 5000-character string.
10. **Ledger Tampering**: Updating or deleting an existing `/shops/userA/sales/sale1` or `/stockMovements/m1` audit record.
11. **PII Leak**: User B reads `/users/userA/private/contact`.
12. **Orphaned Subcollection Write**: Creating `/shops/nonexistent/products/p1` when parent `/shops/nonexistent` does not exist.
