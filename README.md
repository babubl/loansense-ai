# LoanSense AI

**AI-powered debt intelligence platform for Indian SMEs and Chartered Accountants.**

## What It Does

### 📄 Document Scanner
Upload any Indian bank loan sanction letter (PDF). AI extracts:
- All loan terms, rates, tenure, fees
- Hidden clauses (cross-default, acceleration, covenants)
- Prepayment penalties + RBI compliance check
- Rate reset mechanisms and risks
- Risk score + actionable recommendations

### 🧮 Loan Portfolio
Manage your complete business loan stack. Loans auto-populate from document scans. Manual entry supported for all Indian loan types.

### 🏦 Market Rate Matcher  
Your loans matched against 20+ curated bank offers:
- CIBIL score filtering
- Net savings after processing fees
- Break-even month calculation
- Scheme details, validity, conditions

### 📊 Cash Flow Optimizer
Enter seasonal revenue pattern → get month-by-month action plan:
- When to prepay which loan
- When to hold cash / park in liquid funds
- Danger month warnings
- AI-powered or offline analysis

## Architecture

```
src/
├── App.jsx              # Main app with 4 modules + landing
├── design.js            # Design system constants
├── services/
│   ├── pdfService.js    # PDF text extraction (pdf.js, client-side)
│   ├── aiService.js     # Claude API integration + prompts
│   └── financeEngine.js # EMI, amortization, prepayment math
└── data/
    └── marketData.js    # Curated bank offers database
```

## Setup

```bash
git clone https://github.com/babubl/loansense-ai.git
cd loansense-ai
npm install
npm run dev
```

## Deploy

```bash
npm run deploy
```

Live: https://babubl.github.io/loansense-ai/

## API Key Setup

1. Get a Claude API key from console.anthropic.com
2. Click Settings in the app
3. Paste your key — enables real document analysis

Without an API key, the app works in offline/demo mode for portfolio, market matching, and basic cash flow analysis. Document scanning requires an API key.

## Switching to Gemini (free)

To switch from Claude to Gemini Flash (free tier):
1. Get API key from ai.google.dev
2. Update `src/services/aiService.js` — change endpoint to Gemini
3. Keep the same prompts — they work across models

## Tech Stack

- React 18 + Vite
- pdf.js for client-side PDF extraction
- Claude API for document analysis
- Zero UI framework dependencies
- 100% client-side (except AI API calls)

## License

MIT
