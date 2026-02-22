// Financial Calculation Engine
// Bank-accurate EMI, amortization, and restructuring math

export function calcEMI(principal, annualRate, tenureMonths) {
  if (!principal || principal <= 0 || !tenureMonths || tenureMonths <= 0) return 0;
  const r = (annualRate || 0) / 100 / 12;
  if (r === 0) return principal / tenureMonths;
  return (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
}

export function calcTotalInterest(principal, annualRate, tenureMonths) {
  const emi = calcEMI(principal, annualRate, tenureMonths);
  return Math.max(0, emi * tenureMonths - principal);
}

export function calcTotalPayout(principal, annualRate, tenureMonths) {
  return principal + calcTotalInterest(principal, annualRate, tenureMonths);
}

export function calcAmortizationSchedule(principal, annualRate, tenureMonths) {
  const r = annualRate / 100 / 12;
  const emi = calcEMI(principal, annualRate, tenureMonths);
  let balance = principal;
  const schedule = [];
  let totalInterest = 0;

  for (let m = 1; m <= tenureMonths; m++) {
    const interest = balance * r;
    const principalPart = Math.min(emi - interest, balance);
    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;
    schedule.push({
      month: m,
      emi: Math.round(emi),
      interest: Math.round(interest),
      principal: Math.round(principalPart),
      balance: Math.round(balance),
      totalInterestPaid: Math.round(totalInterest),
    });
  }
  return schedule;
}

// Effective cost of loan including processing fees and other upfront costs
export function calcEffectiveCost(principal, annualRate, tenureMonths, upfrontCosts = 0) {
  const emi = calcEMI(principal, annualRate, tenureMonths);
  const netDisbursement = principal - upfrontCosts;
  
  // Use Newton-Raphson to find effective rate
  let guess = annualRate / 100 / 12;
  for (let i = 0; i < 100; i++) {
    let pv = 0, dpv = 0;
    for (let t = 1; t <= tenureMonths; t++) {
      const disc = Math.pow(1 + guess, t);
      pv += emi / disc;
      dpv -= t * emi / (disc * (1 + guess));
    }
    const diff = pv - netDisbursement;
    if (Math.abs(diff) < 0.01) break;
    guess -= diff / dpv;
  }
  return Math.round(guess * 12 * 10000) / 100; // annualized percentage
}

// Calculate savings from switching to a new rate
export function calcSwitchSavings(principal, currentRate, newRate, remainingTenure, switchingCost = 0) {
  const currentInterest = calcTotalInterest(principal, currentRate, remainingTenure);
  const newInterest = calcTotalInterest(principal, newRate, remainingTenure);
  const grossSaving = currentInterest - newInterest;
  const netSaving = grossSaving - switchingCost;
  
  const currentEMI = calcEMI(principal, currentRate, remainingTenure);
  const newEMI = calcEMI(principal, newRate, remainingTenure);
  const monthlyBenefit = currentEMI - newEMI;
  const breakEvenMonths = monthlyBenefit > 0 ? Math.ceil(switchingCost / monthlyBenefit) : Infinity;

  return { grossSaving, netSaving, currentEMI, newEMI, monthlyBenefit, breakEvenMonths };
}

// Prepayment impact calculator
export function calcPrepaymentImpact(principal, rate, tenure, prepayAmount, prepayMonth, penaltyPercent = 0) {
  const schedule = calcAmortizationSchedule(principal, rate, tenure);
  if (prepayMonth > schedule.length || prepayMonth < 1) return null;

  const balanceAtPrepay = schedule[prepayMonth - 1].balance;
  const penaltyCost = balanceAtPrepay * (penaltyPercent / 100);
  const newBalance = balanceAtPrepay - prepayAmount;
  
  if (newBalance <= 0) {
    // Full closure
    const interestPaidSoFar = schedule[prepayMonth - 1].totalInterestPaid;
    const totalInterestWithout = calcTotalInterest(principal, rate, tenure);
    return {
      type: 'closure',
      interestSaved: totalInterestWithout - interestPaidSoFar,
      penaltyCost,
      netSaving: totalInterestWithout - interestPaidSoFar - penaltyCost,
      newTenure: prepayMonth,
      originalTenure: tenure,
    };
  }

  // Partial prepayment — reduce tenure keeping same EMI
  const emi = calcEMI(principal, rate, tenure);
  const mr = rate / 100 / 12;
  const newTenure = mr > 0 ? Math.ceil(Math.log(emi / (emi - newBalance * mr)) / Math.log(1 + mr)) : Math.ceil(newBalance / emi);
  const newTotalInterest = (emi * (prepayMonth + newTenure)) - principal;
  const originalTotalInterest = calcTotalInterest(principal, rate, tenure);

  return {
    type: 'partial',
    interestSaved: originalTotalInterest - newTotalInterest,
    penaltyCost,
    netSaving: originalTotalInterest - newTotalInterest - penaltyCost,
    newTenure: prepayMonth + newTenure,
    originalTenure: tenure,
    tenureReduced: tenure - (prepayMonth + newTenure),
  };
}

// Format helpers
export const formatINR = (n) => {
  if (n == null || isNaN(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (abs >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export const formatINRFull = (n) => {
  if (n == null || isNaN(n)) return '—';
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export const formatRate = (r) => {
  if (r == null || isNaN(r)) return '—';
  return `${r.toFixed(2)}%`;
};
