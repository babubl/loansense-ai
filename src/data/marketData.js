// Market Rate Database
// Sources: Bank websites, published tariff sheets, RBI data
// Last updated: February 2026
// NOTE: For production, this should be updated weekly from DSA rate sheets

export const MARKET_LAST_UPDATED = '2026-02-20';

export const MARKET_OFFERS = [
  // ─── Term Loans ───
  { id: 'sbi-term-1', bank: 'State Bank of India', bankType: 'PSU', loanType: 'term', rate: 10.15, rateType: 'floating_eblr', benchmark: 'EBLR 8.25% + 1.90%', maxAmount: 50000000, minAmount: 500000, minCIBIL: 700, scheme: 'SME Growth Plus', validTill: '2026-03-31', processingFee: '0.50%', maxProcessingFee: 50000, prepayPenalty: 'Nil (RBI mandate for floating)', foreclosure: 'Nil after 12 EMIs', specialConditions: 'GST registered 2+ years, ITR for 2 years', source: 'SBI SME portal' },
  { id: 'hdfc-term-1', bank: 'HDFC Bank', bankType: 'Private', loanType: 'term', rate: 10.50, rateType: 'floating_mclr', benchmark: 'MCLR 8.60% + 1.90%', maxAmount: 100000000, minAmount: 1000000, minCIBIL: 720, scheme: 'Business Advantage Term Loan', validTill: '2026-04-30', processingFee: '1.00%', maxProcessingFee: 200000, prepayPenalty: 'Nil (floating rate)', foreclosure: '2% on outstanding if within 12 months', specialConditions: '3 years business vintage, turnover > ₹50L', source: 'HDFC SME tariff sheet' },
  { id: 'bob-term-1', bank: 'Bank of Baroda', bankType: 'PSU', loanType: 'term', rate: 9.90, rateType: 'floating_eblr', benchmark: 'EBLR 8.15% + 1.75%', maxAmount: 30000000, minAmount: 200000, minCIBIL: 680, scheme: 'Baroda MSME Loan', validTill: '2026-06-30', processingFee: '0.50%', maxProcessingFee: 30000, prepayPenalty: 'Nil', foreclosure: 'Nil', specialConditions: 'MSME Udyam registered', source: 'BoB MSME circular' },
  { id: 'federal-term-1', bank: 'Federal Bank', bankType: 'Private', loanType: 'term', rate: 10.75, rateType: 'floating_eblr', benchmark: 'EBLR 8.50% + 2.25%', maxAmount: 30000000, minAmount: 300000, minCIBIL: 680, scheme: 'FedSME Term Loan', validTill: '2026-06-30', processingFee: '0.75%', maxProcessingFee: 50000, prepayPenalty: 'Nil', foreclosure: '1% after 12 months', specialConditions: 'None', source: 'Federal Bank website' },

  // ─── CC/OD Facilities ───
  { id: 'sbi-ccod-1', bank: 'State Bank of India', bankType: 'PSU', loanType: 'ccod', rate: 9.85, rateType: 'floating_eblr', benchmark: 'EBLR 8.25% + 1.60%', maxAmount: 80000000, minAmount: 100000, minCIBIL: 710, scheme: 'SME Smart Score OD', validTill: '2026-05-31', processingFee: '0.35%', maxProcessingFee: 25000, prepayPenalty: 'N/A (revolving)', foreclosure: 'Nil', specialConditions: 'Requires stock/book debt hypothecation', source: 'SBI SME portal' },
  { id: 'idbi-ccod-1', bank: 'IDBI Bank', bankType: 'PSU', loanType: 'ccod', rate: 10.25, rateType: 'floating_mclr', benchmark: 'MCLR 8.40% + 1.85%', maxAmount: 30000000, minAmount: 200000, minCIBIL: 680, scheme: 'MSME OD Facility', validTill: '2026-03-31', processingFee: '0.25%', maxProcessingFee: 15000, prepayPenalty: 'N/A', foreclosure: 'Nil', specialConditions: 'Udyam registered', source: 'IDBI MSME page' },
  { id: 'bob-ccod-1', bank: 'Bank of Baroda', bankType: 'PSU', loanType: 'ccod', rate: 10.50, rateType: 'floating_eblr', benchmark: 'EBLR 8.15% + 2.35%', maxAmount: 50000000, minAmount: 200000, minCIBIL: 700, scheme: 'Baroda SME OD', validTill: '2026-06-30', processingFee: '0.50%', maxProcessingFee: 30000, prepayPenalty: 'N/A', foreclosure: 'Nil', specialConditions: 'Annual review required', source: 'BoB tariff' },
  { id: 'axis-ccod-1', bank: 'Axis Bank', bankType: 'Private', loanType: 'ccod', rate: 11.00, rateType: 'floating_mclr', benchmark: 'MCLR 8.70% + 2.30%', maxAmount: 100000000, minAmount: 500000, minCIBIL: 720, scheme: 'Business Power OD', validTill: '2026-04-30', processingFee: '0.75%', maxProcessingFee: 100000, prepayPenalty: 'N/A', foreclosure: 'Nil', specialConditions: 'Turnover > ₹1Cr', source: 'Axis SME portal' },

  // ─── MUDRA Loans ───
  { id: 'sbi-mudra-1', bank: 'State Bank of India', bankType: 'PSU', loanType: 'mudra', rate: 9.25, rateType: 'floating_eblr', benchmark: 'EBLR 8.25% + 1.00%', maxAmount: 1000000, minAmount: 50000, minCIBIL: 650, scheme: 'SBI e-Mudra', validTill: '2026-03-31', processingFee: 'Nil', maxProcessingFee: 0, prepayPenalty: 'Nil', foreclosure: 'Nil', specialConditions: 'Instant digital sanction for existing SBI customers', source: 'SBI MUDRA page' },
  { id: 'bajaj-mudra-1', bank: 'Bajaj Finserv', bankType: 'NBFC', loanType: 'mudra', rate: 10.50, rateType: 'fixed', benchmark: 'Fixed rate', maxAmount: 1000000, minAmount: 100000, minCIBIL: 650, scheme: 'MUDRA Business Loan', validTill: '2026-05-31', processingFee: '1.00%', maxProcessingFee: 10000, prepayPenalty: '3% Y1, Nil after', foreclosure: '3% Y1, 2% Y2, Nil Y3+', specialConditions: 'Business vintage 1+ year', source: 'Bajaj Finserv website' },
  { id: 'union-mudra-1', bank: 'Union Bank', bankType: 'PSU', loanType: 'mudra', rate: 9.50, rateType: 'floating_eblr', benchmark: 'EBLR 8.20% + 1.30%', maxAmount: 1000000, minAmount: 50000, minCIBIL: 640, scheme: 'Union MUDRA Kishore', validTill: '2026-03-31', processingFee: 'Nil', maxProcessingFee: 0, prepayPenalty: 'Nil', foreclosure: 'Nil', specialConditions: 'Udyam certificate required', source: 'Union Bank MUDRA page' },

  // ─── Vehicle/Equipment Finance ───
  { id: 'kotak-vehicle-1', bank: 'Kotak Mahindra', bankType: 'Private', loanType: 'vehicle', rate: 9.99, rateType: 'fixed', benchmark: 'Fixed', maxAmount: 50000000, minAmount: 300000, minCIBIL: 720, scheme: 'Fleet Finance', validTill: '2026-04-30', processingFee: '1.50%', maxProcessingFee: 100000, prepayPenalty: '4% Y1, 2% Y2, Nil Y3+', foreclosure: '4% Y1, 2% Y2, Nil Y3+', specialConditions: 'New commercial vehicles only', source: 'Kotak CV portal' },
  { id: 'icici-vehicle-1', bank: 'ICICI Bank', bankType: 'Private', loanType: 'vehicle', rate: 10.50, rateType: 'fixed', benchmark: 'Fixed', maxAmount: 30000000, minAmount: 200000, minCIBIL: 700, scheme: 'Commercial Vehicle Loan', validTill: '2026-03-31', processingFee: '1.00%', maxProcessingFee: 50000, prepayPenalty: '2% on outstanding', foreclosure: '2% on outstanding', specialConditions: 'New and used vehicles', source: 'ICICI CV page' },
  { id: 'sbi-vehicle-1', bank: 'State Bank of India', bankType: 'PSU', loanType: 'vehicle', rate: 9.50, rateType: 'floating_eblr', benchmark: 'EBLR 8.25% + 1.25%', maxAmount: 30000000, minAmount: 200000, minCIBIL: 680, scheme: 'SBI Fleet Finance', validTill: '2026-03-31', processingFee: '0.50%', maxProcessingFee: 30000, prepayPenalty: 'Nil (floating)', foreclosure: 'Nil after 6 months', specialConditions: 'Fleet size 3+ vehicles', source: 'SBI transport finance' },

  // ─── Working Capital ───
  { id: 'pnb-wc-1', bank: 'Punjab National Bank', bankType: 'PSU', loanType: 'working', rate: 10.60, rateType: 'floating_eblr', benchmark: 'EBLR 8.30% + 2.30%', maxAmount: 50000000, minAmount: 200000, minCIBIL: 680, scheme: 'PNB SME Working Capital', validTill: '2026-06-30', processingFee: '0.50%', maxProcessingFee: 50000, prepayPenalty: 'Nil', foreclosure: 'Nil after 6 months', specialConditions: 'GST returns for 1 year', source: 'PNB SME page' },
  { id: 'axis-wc-1', bank: 'Axis Bank', bankType: 'Private', loanType: 'working', rate: 11.25, rateType: 'floating_mclr', benchmark: 'MCLR 8.70% + 2.55%', maxAmount: 100000000, minAmount: 1000000, minCIBIL: 720, scheme: 'Business Power WC', validTill: '2026-04-30', processingFee: '1.00%', maxProcessingFee: 200000, prepayPenalty: '2% on prepaid amount', foreclosure: '2% on outstanding', specialConditions: 'Turnover > ₹1Cr, 2 year vintage', source: 'Axis SME portal' },
  { id: 'hdfc-wc-1', bank: 'HDFC Bank', bankType: 'Private', loanType: 'working', rate: 10.90, rateType: 'floating_mclr', benchmark: 'MCLR 8.60% + 2.30%', maxAmount: 50000000, minAmount: 500000, minCIBIL: 710, scheme: 'HDFC WC Demand Loan', validTill: '2026-04-30', processingFee: '0.75%', maxProcessingFee: 100000, prepayPenalty: 'Nil (floating)', foreclosure: '1% within 6 months, Nil after', specialConditions: 'Banking with HDFC for 6+ months', source: 'HDFC SME tariff' },
];

export const LOAN_TYPE_MAP = {
  term: { label: 'Term Loan', icon: '🏦', color: '#4dabf7' },
  ccod: { label: 'CC/OD Facility', icon: '💳', color: '#ffd43b' },
  mudra: { label: 'MUDRA Loan', icon: '🏛️', color: '#69db7c' },
  vehicle: { label: 'Vehicle/Equipment', icon: '🚛', color: '#ff922b' },
  working: { label: 'Working Capital', icon: '⚙️', color: '#da77f2' },
};

// Match offers for a specific loan
export function findMatchingOffers(loan, cibilScore = 700) {
  const principal = loan.principal || loan.sanctionAmount || 0;
  const currentRate = loan.interestRate || loan.rate || 0;

  return MARKET_OFFERS
    .filter(o => {
      if (o.loanType !== loan.type && o.loanType !== loan.loanType) return false;
      if (o.minCIBIL > cibilScore) return false;
      if (o.maxAmount < principal) return false;
      if (o.minAmount > principal) return false;
      if (o.rate >= currentRate) return false; // only show better rates
      return true;
    })
    .map(o => {
      const tenure = loan.tenureMonths || loan.tenure || 36;
      const currentInterest = calcTotalInterestHelper(principal, currentRate, tenure);
      const newInterest = calcTotalInterestHelper(principal, o.rate, tenure);
      const processingCost = Math.min(
        principal * (parseFloat(o.processingFee) / 100 || 0),
        o.maxProcessingFee || Infinity
      );
      const grossSaving = currentInterest - newInterest;
      const netSaving = grossSaving - processingCost;
      const currentEMI = calcEMIHelper(principal, currentRate, tenure);
      const newEMI = calcEMIHelper(principal, o.rate, tenure);
      const monthlyBenefit = currentEMI - newEMI;
      const breakEven = monthlyBenefit > 0 ? Math.ceil(processingCost / monthlyBenefit) : 999;

      return {
        ...o,
        grossSaving: Math.round(grossSaving),
        netSaving: Math.round(netSaving),
        processingCost: Math.round(processingCost),
        currentEMI: Math.round(currentEMI),
        newEMI: Math.round(newEMI),
        monthlyBenefit: Math.round(monthlyBenefit),
        breakEvenMonths: breakEven,
        rateDiff: currentRate - o.rate,
      };
    })
    .filter(o => o.netSaving > 0)
    .sort((a, b) => b.netSaving - a.netSaving);
}

function calcEMIHelper(p, r, t) {
  if (!p || p <= 0 || !t || t <= 0) return 0;
  const mr = r / 100 / 12;
  if (mr === 0) return p / t;
  return (p * mr * Math.pow(1 + mr, t)) / (Math.pow(1 + mr, t) - 1);
}

function calcTotalInterestHelper(p, r, t) {
  return calcEMIHelper(p, r, t) * t - p;
}
