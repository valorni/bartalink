# File: `docs/project-overview.md`

# BartaLink Project Overview

## 1. Product Summary

BartaLink is a barter marketplace platform that allows users to exchange goods and services without direct cash payment.

The platform lets users create listings for items or services they have, browse other users’ listings, make swap offers, negotiate, agree on an exchange, complete the swap offline, and review each other after the exchange.

The first version of BartaLink will focus on proving the core barter workflow before adding advanced features like wallet, escrow, auction, delivery, AI matching, and full KYC.

---

## 2. Core Problem

Many people have items, skills, or services they no longer need or can exchange, but there is no structured, trusted, and convenient platform for arranging barter transactions.

Existing informal barter usually happens through WhatsApp groups, social media posts, word of mouth, or direct negotiation. These methods often lack:

* Trust
* Proper listing structure
* Search and discovery
* Clear negotiation flow
* Swap history
* User reviews
* Admin moderation
* Dispute visibility

BartaLink aims to organize this process into a proper digital marketplace.

---

## 3. Product Goal

The goal of the MVP is to allow users to complete a basic barter transaction from start to finish.

The core MVP flow is:

```text
Register/Login
    ↓
Create Profile
    ↓
Create Listing
    ↓
Browse Listings
    ↓
Make Swap Offer
    ↓
Message/Negotiate
    ↓
Accept Offer
    ↓
Exchange Created
    ↓
Both Users Confirm Completion
    ↓
Listings Marked As Swapped
    ↓
Users Review Each Other
```

The MVP is successful when a user can list something they have, another user can make an offer, both parties can agree, the exchange can be tracked, and both users can confirm completion.

---

## 4. Target Users

Initial target users may include:

* Students
* Young professionals
* Small business owners
* Freelancers
* People with unused items
* People offering services
* People looking to reduce cash spending
* Local communities where physical exchange is possible

The first MVP should be designed for simple local exchanges before expanding into delivery, escrow, or nationwide transactions.

---

## 5. What Users Can Exchange

BartaLink supports both goods and services.

### Goods Examples

* Phones
* Laptops
* Clothes
* Shoes
* Books
* Furniture
* Electronics
* Home appliances
* Accessories

### Services Examples

* Graphic design
* Haircut
* Phone repair
* Tutoring
* Photography
* Cleaning
* Web design
* Tailoring
* Social media management

The platform should allow:

* Goods for goods
* Goods for services
* Services for goods
* Services for services

---

## 6. MVP Scope

### Included in MVP

The first MVP includes:

* User registration and login
* Email verification
* Password reset
* Refresh token authentication
* User profile
* Categories
* Listing creation
* Listing browsing
* Listing search/filtering
* Swap offer creation
* Offer acceptance/rejection/cancellation
* Basic offer messaging
* Exchange creation
* Exchange completion confirmation
* User reviews
* Reports
* Basic admin moderation

---

## 7. Out of Scope for MVP

The following features are intentionally excluded from the first MVP:

* Wallet
* Escrow
* Auction
* Delivery integration
* AI matching
* Full KYC
* Payment system
* Real-time chat with WebSocket
* Push notifications
* Advanced fraud detection
* In-app dispute resolution workflow
* Subscription/payment monetization
* Sponsored listings
* Advanced analytics dashboard

These features can be added later after the core barter system works.

---

## 8. Future Feature Roadmap

### Phase 1: Core MVP

Focus:

* Authentication
* Profiles
* Listings
* Swap offers
* Messages
* Exchanges
* Reviews
* Reports
* Basic admin controls

Goal:

Allow users to complete a barter transaction from listing to review.

---

### Phase 2: Trust and Safety

Possible additions:

* Phone verification
* Identity verification
* KYC status
* Verified badge
* User trust score
* Better reporting
* Admin review queue
* Suspicious activity tracking
* Basic dispute management

Goal:

Improve trust between users.

---

### Phase 3: Transaction Support

Possible additions:

* Delivery requests
* Meetup scheduling
* Exchange location preference
* Escrow
* Wallet
* Transaction protection fee
* Delivery partner integration

Goal:

Make exchanges safer and more convenient.

---

### Phase 4: Marketplace Growth

Possible additions:

* Saved listings
* Wishlist
* Smart matching
* Recommended listings
* Follow users
* Listing boost
* Sponsored listings
* Referral system

Goal:

Increase marketplace activity and user retention.

---

### Phase 5: Advanced Features

Possible additions:

* Auction
* AI matching
* AI listing suggestions
* AI value estimation
* Mobile push notifications
* Real-time chat
* Web app
* Admin analytics dashboard

Goal:

Expand BartaLink into a full barter marketplace platform.

---

## 9. Main MVP Modules

The backend MVP is divided into the following modules:

### Auth Module

Handles:

* Registration
* Login
* JWT access token
* Refresh token
* Email verification
* Password reset
* Logout
* Account security

---

### User/Profile Module

Handles:

* User account details
* Public profile
* Profile update
* Location
* Profile image
* User rating summary
* Completed swap count

---

### Category Module

Handles:

* Listing categories
* Category management
* Default marketplace categories

---

### Listing Module

Handles:

* Creating listings
* Updating listings
* Removing listings
* Viewing listing details
* Browsing listings
* Searching/filtering listings
* Listing status management

---

### Swap Offer Module

Handles:

* Making swap offers
* Viewing sent offers
* Viewing received offers
* Accepting offers
* Rejecting offers
* Cancelling offers
* Offer status tracking

---

### Message Module

Handles:

* Messages tied to swap offers
* Negotiation between users
* Viewing offer conversation history

---

### Exchange Module

Handles:

* Creating exchanges after accepted offers
* Tracking active exchanges
* Confirming completion
* Cancelling exchanges
* Updating listing statuses after completion

---

### Review Module

Handles:

* Leaving reviews
* Viewing reviews
* Rating users after completed exchanges

---

### Report/Admin Module

Handles:

* Reporting listings
* Reporting users
* Admin listing moderation
* Admin user suspension
* Admin report review

---

## 10. Main User Journey

### 1. Register

A user creates an account using their email, password, and basic details.

### 2. Verify Email

The user verifies their email using an OTP or verification link.

### 3. Complete Profile

The user adds profile information such as name, phone number, location, profile photo, and bio.

### 4. Create Listing

The user creates a listing for an item or service they want to barter.

### 5. Browse Listings

Other users browse available listings using category, location, keyword, and other filters.

### 6. Make Offer

Another user makes a swap offer using one of their own available listings or a service.

### 7. Negotiate

Both users can discuss the offer through messages linked to the swap offer.

### 8. Accept Offer

The listing owner accepts the offer.

### 9. Exchange Created

The system creates an exchange and marks involved listings as reserved.

### 10. Complete Offline Swap

The users meet or arrange exchange outside the platform.

### 11. Confirm Completion

Each user confirms that the exchange was completed.

### 12. Leave Review

After completion, both users can review each other.

---

## 11. Technology Stack

### Backend

* Java 21
* Spring Boot
* Spring Security
* JWT
* Spring Data JPA
* PostgreSQL
* Flyway
* Lombok
* Docker

### Development Tools

* IntelliJ IDEA
* Git
* GitHub
* Postman
* Docker Desktop

### Future Frontend/Mobile

* Flutter for mobile app
* Web frontend can be added later if needed

---

## 12. Architecture Style

BartaLink uses a modular monolith architecture.

This means the application is built as one Spring Boot backend, but the codebase is divided into clear modules.

Benefits:

* Easier to build than microservices
* Easier to understand as a solo developer
* Easier to deploy
* Still clean enough for future growth
* Allows future features to be added without destroying the existing structure

Each major business area has its own package.

Example:

```text
auth
user
profile
listing
offer
exchange
message
review
report
admin
common
config
```

---

## 13. Future Expansion Strategy

The MVP should be built in a way that allows future features to attach naturally.

Examples:

### KYC

KYC should attach to the user account.

```text
KycVerification → User
```

### Auction

Auction should attach to listings.

```text
Auction → Listing
```

### Wallet/Escrow

Wallet and escrow should attach to exchanges.

```text
WalletTransaction → Exchange
```

### Delivery

Delivery should attach to exchanges.

```text
DeliveryRequest → Exchange
```

### AI Matching

AI matching should read from listings, categories, user preferences, and location data.

```text
AI Matching → Listing + UserPreference + Category + Location
```

---

## 14. Product Principles

BartaLink should follow these product principles:

### Keep the MVP Simple

Build the core barter flow first before adding advanced features.

### Protect Trust

Every major feature should improve user trust, safety, or clarity.

### Avoid Overbuilding Early

Do not add wallet, auction, escrow, AI, or delivery until the core exchange system works.

### Build for Extension

The MVP should not be messy. Future features should have clean places to enter.

### Make User Actions Clear

Users should always understand:

* What they are offering
* What they are receiving
* Who they are exchanging with
* What the current status is
* What action is required next

---

## 15. Success Criteria for MVP

The MVP can be considered functional when:

* Users can register and log in
* Users can create and update profiles
* Users can create listings
* Users can browse available listings
* Users can make swap offers
* Listing owners can accept or reject offers
* Users can message within an offer
* Accepted offers create exchanges
* Both users can confirm exchange completion
* Completed exchanges mark listings as swapped
* Users can review each other
* Users can report bad listings or users
* Admins can moderate reports, users, and listings

---

## 16. Long-Term Vision

The long-term vision is to make BartaLink a trusted barter marketplace where people can exchange value without always relying on cash.

Over time, BartaLink can become:

* A local barter app
* A student/community exchange platform
* A goods and services marketplace
* A trust-based alternative to traditional buying and selling
* A platform with delivery, escrow, wallet, auction, and AI matching

The first step is to build the foundation properly.

---



