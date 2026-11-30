# TornTreasury Frontend (Next.js 14+ App Router)

Modern, tactical financial dashboard for TornTreasury — Personal Torn City Financial Operating System.

## Architecture
- **Framework**: Next.js 14+ App Router (React 18, JavaScript / JSX)
- **Styling**: Tailwind CSS + Custom Cyberpunk Financial aesthetic
- **Icons**: Lucide React
- **Hosting**: Vercel

## Key Features & Views
1. **Dual TCT / Local Clocks**: Live second-by-second Torn City Time (UTC) and Local Time ticking clocks.
2. **Global Sync Hub**: One-click sync button with loading states, last-synced timestamp, and backend connectivity indicator.
3. **Net Worth Sovereign Balance**: Proportional interactive asset breakdown bar, formatted currency ($), and granular asset cards (Pocket cash, City Bank, Cayman offshore, Faction vault, Stocks, Points, Casino chips).
4. **Torn City Bank Vault**: Real-time accrued interest ticker, maturity countdown timer (Days, Hours, Minutes, Seconds), and progress bar.
5. **Mugging Casualties & Defense Hub**: Total cash lost, total plunder won, net P&L tally, filterable casualty feed table with direct profile links (`https://www.torn.com/profiles.php?XID=...`) and stealth indicators.
6. **Itemized Travel & Bazaar Ledger (COGS)**: Overseas items (Plushies, Flowers, Drugs), buy cost, sold revenue, realized profit, ROI %, and in-stock inventory valuation (unsold stock counted as assets, not losses).
7. **Historical Activity Stream**: Searchable, categorizable deduplicated logs with dual timestamps.

## Environment Variables (`.env.local`)
```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_APP_SECRET=torntreasury_secret_key_2025
```

## Running Locally
```bash
# Install dependencies
npm install

# Run development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploying to Vercel
1. Push `trontreasury-fe` to a separate dedicated GitHub repository.
2. Import project into Vercel.
3. Configure Environment Variables:
   - `NEXT_PUBLIC_BACKEND_URL`: URL of your deployed Render backend (e.g. `https://your-backend.onrender.com`)
   - `NEXT_PUBLIC_APP_SECRET`: Matching passphrase configured on backend
4. Click **Deploy**.
