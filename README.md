# RecycleRewards

## Overview

RecycleRewards is a Web3 project built on the Stacks blockchain using Clarity smart contracts. It incentivizes recycling by allowing users to earn redeemable points for verified recycling activities. These points can be used to purchase eco-friendly products from a decentralized marketplace. The blockchain ensures transparent tracking of recycling efforts, reducing fraud and promoting environmental sustainability.

This project addresses real-world problems such as:
- **Low Recycling Rates**: Many people don't recycle due to lack of incentives. RecycleRewards gamifies the process with rewards.
- **Lack of Transparency in Recycling Supply Chains**: Blockchain provides immutable records of recycling events, helping verify claims by recycling centers and users.
- **Access to Eco-Products**: Points earned can be spent on sustainable goods, encouraging a circular economy.
- **Environmental Impact**: By tracking and rewarding recycling, it reduces waste in landfills, lowers carbon footprints, and supports global sustainability goals like the UN's SDGs (e.g., SDG 12: Responsible Consumption and Production).
- **Data Integrity**: Decentralized verification prevents tampering with recycling data, which is common in centralized systems.

The system integrates off-chain verification (e.g., via QR codes at recycling stations or IoT devices) with on-chain recording for trustless operation.

## How It Works

1. **User Registration**: Users connect their Stacks wallet and register a profile.
2. **Recycling Submission**: Users submit proof of recycling (e.g., via app scanning a QR at a recycling bin). An oracle or partnered verifier confirms it off-chain and triggers on-chain minting of points.
3. **Earn Points**: Verified recycling earns RecycleTokens (points), tracked on the blockchain.
4. **Browse and Purchase**: Users view eco-products in the marketplace and redeem points for them. Products could be NFTs representing physical goods or digital certificates.
5. **Governance**: Community votes on new products, reward rates, or partnerships.
6. **Tracking and Analytics**: All recycling data is queryable on-chain for personal dashboards or global impact reports.

The project uses 6 Clarity smart contracts for modularity, security, and scalability.

## Smart Contracts

All contracts are written in Clarity, the secure smart contract language for Stacks. They follow best practices: no reentrancy, explicit error handling, and postconditions for safety.

1. **RecycleToken.clar** (Fungible Token Contract)
   - Implements SIP-10 standard for the RecycleToken (RT), the points system.
   - Functions: mint (admin-only, triggered by verified recycling), transfer, burn (for redemptions), get-balance.
   - Purpose: Manages the issuance and circulation of points. Only verifiable recycling events can mint new tokens, ensuring economic integrity.
   - Key Traits: Uses `ft-trait` for interoperability.

2. **UserProfile.clar** (User Management Contract)
   - Stores user data like wallet address, recycling history (list of event IDs), and total points earned.
   - Functions: register-user, update-profile, get-recycling-history, get-user-stats.
   - Purpose: Provides a decentralized identity for users, allowing them to track personal impact without centralized databases.
   - Security: Only the user can update their profile; reads are public for transparency.

3. **RecyclingEvent.clar** (Event Tracking Contract)
   - Records recycling submissions with details like material type, weight, location, and timestamp.
   - Functions: submit-event (with off-chain proof hash), verify-event (admin/oracle), reward-event (mints tokens via RecycleToken).
   - Purpose: Immutable ledger for recycling actions, solving fraud in self-reported systems. Integrates with oracles for real-world verification.
   - Data Structures: Maps event-ID to structs (material: string, amount: uint, verified: bool).

4. **ProductCatalog.clar** (Product Listing Contract)
   - Manages a catalog of eco-products (e.g., reusable bags, solar chargers) with details like name, description, point-cost, and availability.
   - Functions: add-product (admin), update-product, list-products, get-product-details.
   - Purpose: Decentralized store for eco-goods, ensuring products are vetted for sustainability.
   - Governance Integration: Products can be proposed via the Governance contract.

5. **Marketplace.clar** (Redemption Contract)
   - Handles purchasing products with RecycleTokens.
   - Functions: purchase-product (burns tokens, issues NFT receipt), refund (admin, in case of disputes), get-purchase-history.
   - Purpose: Facilitates a trustless exchange, where points are burned upon redemption to prevent inflation. Receipts can be NFTs for proof of ownership.
   - Integration: Calls RecycleToken for burns and ProductCatalog for availability checks.

6. **Governance.clar** (DAO-like Governance Contract)
   - Enables community governance for system parameters.
   - Functions: propose-change (e.g., new reward rate), vote-on-proposal, execute-proposal.
   - Purpose: Decentralizes control, allowing token holders to influence reward multipliers, new partnerships, or product additions. Solves centralized decision-making in eco-initiatives.
   - Mechanics: Uses token-weighted voting; proposals have a quorum and timeout.

## Tech Stack

- **Blockchain**: Stacks (secured by Bitcoin).
- **Smart Contracts**: Clarity (version 2+ for advanced features like traits).
- **Frontend**: Suggested integration with Hiro Wallet for Stacks, React/Vue for UI, and Leather wallet for user auth.
- **Off-Chain Components**: Node.js backend for oracle verification (e.g., integrating with recycling IoT devices), IPFS for storing product images/descriptions.
- **Testing**: Clarinet for local development and testing contracts.

## Installation and Deployment

### Prerequisites
- Install Clarinet: `cargo install clarinet`.
- Stacks wallet (e.g., Hiro) for testnet/mainnet deployment.
- Node.js for any off-chain scripts.

### Steps
1. Clone the repo: 
`git clone <repo-url>`
2. Navigate to the project: `cd RecycleRewards/contracts`.
3. Initialize Clarinet project: `clarinet new .` (if not already set up).
4. Write/test contracts in the `contracts/` folder.
5. Test locally: `clarinet test`.
6. Deploy to Stacks testnet: Use Clarinet or Stacks CLI to deploy each contract.
7. Interact: Use Clarinet console or integrate with a frontend.

For full deployment, configure contract dependencies in `Clarinet.toml` (e.g., RecycleToken must be deployed before Marketplace).

## Usage Examples

- **Earning Points**: Call `RecyclingEvent::submit-event` with proof, then `verify-event` to mint tokens.
- **Redeeming**: Query `ProductCatalog::list-products`, then `Marketplace::purchase-product`.
- **Governance**: Stake tokens and vote on proposals.

## Roadmap
- Integrate real oracles (e.g., Chainlink on Stacks if available).
- Mobile app for QR-based recycling submissions.
- Partnerships with recycling firms for real-world pilots.
- Audit contracts for security.

## Contributing
Fork the repo, create a branch, and submit a PR. Focus on Clarity best practices.

## License
MIT License. See LICENSE file for details.