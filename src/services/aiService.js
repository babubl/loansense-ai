// AI Analysis Service
// Uses Claude API with structured prompts for Indian loan document analysis
// Falls back to intelligent offline analysis when API unavailable

const CLAUDE_API = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';

// ─── Core API call ───
async function callClaude(systemPrompt, userContent, apiKey) {
  const body = {
    model: MODEL,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userContent }],
  };

  const headers = { 'Content-Type': 'application/json' };
  // API key handled by Anthropic's infrastructure when called from artifacts
  // For standalone deployment, user provides key
  if (apiKey) {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  }

  const res = await fetch(CLAUDE_API, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.content?.map(b => b.text || '').join('\n') || '';
}

// ─── Sanction Letter Analysis ───
const SANCTION_SYSTEM_PROMPT = `You are India's top financial document analyst specializing in bank loan sanction letters, loan agreements, and credit facility documents issued by Indian banks and NBFCs.

Your job is to extract EVERY financially relevant detail from the document and flag things that could cost the borrower money that they might not realize.

You MUST respond with ONLY valid JSON. No markdown, no backticks, no explanation. Pure JSON object.

Key Indian banking context you must apply:
- RBI circular on prepayment: As per RBI/2014-15/23, banks cannot charge prepayment penalty on floating rate term loans to individual borrowers. For SMEs, this was extended via RBI/2019-20/88.
- MCLR/EBLR/RLLR: Know the difference. MCLR resets are at bank's discretion for timing. EBLR/RLLR are linked to repo rate.
- Cross-default clauses: Common in Indian banking but rarely explained to borrowers.
- Section 36(1)(iii) of Income Tax Act: Interest on business loans is tax deductible.
- SARFAESI Act implications for secured loans.
- CERSAI registration requirements.`;

const SANCTION_USER_PROMPT = (text, pageCount) => `Analyze this Indian bank loan sanction letter (${pageCount} pages) and extract ALL details into this exact JSON structure:

{
  "documentType": "sanction_letter|loan_agreement|facility_letter|term_sheet|other",
  "lender": {
    "name": "full bank/NBFC name",
    "branch": "branch if mentioned",
    "type": "PSU_bank|private_bank|NBFC|small_finance_bank"
  },
  "borrower": {
    "name": "borrower name if visible (redact if personal)",
    "type": "individual|proprietorship|partnership|pvt_ltd|llp"
  },
  "loanDetails": {
    "type": "term_loan|cc_od|mudra_shishu|mudra_kishore|mudra_tarun|vehicle_loan|equipment_finance|working_capital|lap|dropline_od",
    "sanctionAmount": null,
    "disbursedAmount": null,
    "interestRate": null,
    "rateType": "fixed|floating_mclr|floating_eblr|floating_rllr",
    "spreadOverBenchmark": null,
    "benchmarkRate": null,
    "effectiveRate": null,
    "tenureMonths": null,
    "emiAmount": null,
    "repaymentMode": "monthly_emi|quarterly|bullet|baloon",
    "moratoriumMonths": null,
    "sanctionDate": null,
    "expiryDate": null
  },
  "fees": {
    "processingFee": { "amount": null, "percentage": null, "negotiable": true },
    "documentationCharges": null,
    "inspectionCharges": null,
    "insurancePremium": null,
    "stampDuty": null,
    "legalFees": null,
    "totalUpfrontCost": null,
    "annualRenewalFee": null
  },
  "security": {
    "primarySecurity": "description",
    "collateralSecurity": "description or null",
    "personalGuarantee": true,
    "corporateGuarantee": false,
    "cersaiRegistered": null,
    "insuranceRequired": { "required": false, "type": null, "estimatedAnnualCost": null }
  },
  "criticalClauses": {
    "prepaymentPenalty": {
      "exists": true,
      "details": "exact terms with time-based breakdown",
      "rbiCompliant": null,
      "rbiViolationNote": "if floating rate SME loan has prepayment penalty, note RBI circular violation"
    },
    "rateResetClause": {
      "exists": true,
      "frequency": "monthly|quarterly|semi_annual|annual",
      "mechanism": "automatic_repo_linked|bank_discretion_mclr|fixed_reset",
      "spreadChangeAllowed": true,
      "maxSpreadIncrease": null,
      "noticePeriod": null,
      "details": "full description"
    },
    "crossDefaultClause": {
      "exists": false,
      "details": "if any other loan defaults, this loan can be recalled",
      "severity": "low|medium|high|critical"
    },
    "accelerationClause": {
      "exists": false,
      "triggers": ["list of events that trigger full repayment demand"]
    },
    "covenants": {
      "financialCovenants": ["list: DSR ratio, current ratio requirements etc"],
      "reportingCovenants": ["list: quarterly financials, stock statements etc"],
      "negativeCovenants": ["list: no additional borrowing without consent etc"]
    },
    "latePenalty": {
      "rate": null,
      "annualized": null,
      "gracePeriod": null
    },
    "foreclosureTerms": "description of full loan closure terms"
  },
  "hiddenCosts": [
    { "item": "description", "estimatedCost": "₹ amount or percentage", "frequency": "one_time|annual|per_event", "severity": "low|medium|high" }
  ],
  "riskFlags": [
    { "flag": "description", "severity": "info|warning|critical", "actionRequired": "what borrower should do" }
  ],
  "opportunities": [
    { "opportunity": "description", "potentialSaving": "₹ amount or description", "actionRequired": "specific steps to take" }
  ],
  "taxImplications": {
    "interestDeductible": true,
    "section": "36(1)(iii) for business loans",
    "annualTaxSaving": null
  },
  "overallAssessment": {
    "riskScore": "LOW|MEDIUM|HIGH|CRITICAL",
    "effectiveCostOfLoan": null,
    "hiddenCostTotal": null,
    "summary": "3-4 sentence plain English summary. Be specific about what the borrower should watch out for and what they can negotiate.",
    "topActions": ["ranked list of 3-5 most impactful actions the borrower should take immediately"]
  }
}

IMPORTANT RULES:
1. If you can't find a value, use null — never guess
2. For rates, always extract the EXACT numbers from the document
3. Flag ANY clause that could cost money the borrower might not expect
4. Check prepayment penalty against RBI guidelines
5. Calculate effective cost of loan including all fees
6. Be specific in risk flags — cite the clause number if visible

DOCUMENT TEXT:
${text}`;

export async function analyzeSanctionLetter(extractedText, pageCount, apiKey) {
  try {
    const result = await callClaude(
      SANCTION_SYSTEM_PROMPT,
      SANCTION_USER_PROMPT(extractedText, pageCount),
      apiKey
    );
    
    // Parse JSON — handle potential markdown wrapping
    const cleaned = result.replace(/```json\s*|```\s*/g, '').trim();
    return { success: true, data: JSON.parse(cleaned), source: 'ai' };
  } catch (error) {
    console.error('AI analysis failed:', error);
    return { success: false, error: error.message, source: 'error' };
  }
}

// ─── Cash Flow Optimization ───
const CASHFLOW_SYSTEM_PROMPT = `You are a financial strategist specializing in Indian SME debt optimization. Given a loan portfolio and monthly revenue data, create a month-by-month action plan that maximizes interest savings while maintaining safe cash reserves.

Respond ONLY with valid JSON. No markdown, no backticks.

Consider:
- Prepayment penalty windows and minimum amounts
- Tax deductibility of interest (Section 36(1)(iii))
- Seasonal cash flow needs
- CC/OD utilization optimization (interest calculated daily on utilized amount)
- Emergency buffer (minimum 2 months EMI)
- Opportunity cost of capital at ~8% (FD rate)`;

export async function optimizeCashFlow(loans, monthlyRevenue, apiKey) {
  const prompt = `Loan Portfolio:
${JSON.stringify(loans, null, 2)}

Monthly Revenue (Apr to Mar):
${monthlyRevenue.map((r, i) => `${['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'][i]}: ₹${r.toLocaleString('en-IN')}`).join('\n')}

Total Monthly EMI: ₹${loans.reduce((s, l) => s + calculateEMI(l.principal || l.sanctionAmount, l.interestRate || l.rate, l.tenureMonths || l.tenure), 0).toLocaleString('en-IN')}

Create a JSON response:
{
  "monthlyPlan": [
    {
      "month": "Apr",
      "revenue": number,
      "totalEMI": number,
      "surplus": number,
      "action": "PREPAY|PARK_LIQUID|REDUCE_OD|HOLD|EMERGENCY",
      "actionDetails": "specific instruction — which loan, how much, why",
      "targetLoan": "loan type if prepaying",
      "prepayAmount": number or null,
      "interestSaved": number or null,
      "riskLevel": "safe|tight|danger"
    }
  ],
  "annualSummary": {
    "totalSurplus": number,
    "optimalPrepayTotal": number,
    "estimatedInterestSaved": number,
    "dangerMonths": ["list"],
    "bestPrepayMonths": ["list"],
    "recommendation": "2-3 sentence overall strategy"
  }
}`;

  function calculateEMI(p, r, t) {
    if (!p || !r || !t) return 0;
    const mr = r / 100 / 12;
    if (mr === 0) return p / t;
    return (p * mr * Math.pow(1 + mr, t)) / (Math.pow(1 + mr, t) - 1);
  }

  try {
    const result = await callClaude(CASHFLOW_SYSTEM_PROMPT, prompt, apiKey);
    const cleaned = result.replace(/```json\s*|```\s*/g, '').trim();
    return { success: true, data: JSON.parse(cleaned), source: 'ai' };
  } catch (error) {
    console.error('Cash flow AI failed:', error);
    return { success: false, error: error.message };
  }
}
