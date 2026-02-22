import { useState, useRef, useEffect, useCallback } from 'react';
import { C, FONTS, inputStyle, btnPrimary, btnSecondary } from './design.js';
import { calcEMI, calcTotalInterest, calcTotalPayout, calcEffectiveCost, calcSwitchSavings, calcPrepaymentImpact, formatINR, formatINRFull, formatRate } from './services/financeEngine.js';
import { extractTextFromPDF, fileToBase64 } from './services/pdfService.js';
import { analyzeSanctionLetter, optimizeCashFlow } from './services/aiService.js';
import { MARKET_OFFERS, MARKET_LAST_UPDATED, LOAN_TYPE_MAP, findMatchingOffers } from './data/marketData.js';

// ═══════════════════════════════════════════════════════════════
// SHARED UI COMPONENTS
// ═══════════════════════════════════════════════════════════════
function Badge({ children, color = C.accent, bg }) {
  return <span style={{ display: 'inline-block', background: bg || `${color}18`, color, padding: '3px 10px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', fontFamily: FONTS.mono }}>{children}</span>;
}

function Card({ children, style, onClick, glow }) {
  return <div onClick={onClick} style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: '14px', padding: '20px', transition: 'all 0.2s', cursor: onClick ? 'pointer' : 'default', ...(glow ? { boxShadow: `0 0 20px ${glow}15` } : {}), ...style }}>{children}</div>;
}

function Stat({ label, value, color = C.accent, sub }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '9px', color: C.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4, fontFamily: FONTS.mono }}>{label}</div>
      <div style={{ fontSize: '19px', fontWeight: 800, color, fontFamily: FONTS.mono }}>{value}</div>
      {sub && <div style={{ fontSize: '10px', color: C.textDim, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function RiskBadge({ level }) {
  const map = { LOW: [C.accent, 'LOW RISK'], MEDIUM: [C.warning, 'MEDIUM RISK'], HIGH: [C.danger, 'HIGH RISK'], CRITICAL: ['#ff4757', 'CRITICAL'] };
  const [color, label] = map[level] || map.MEDIUM;
  return <Badge color={color}>{label}</Badge>;
}

function Spinner({ text }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 20px' }}>
      <div style={{ width: 48, height: 48, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: '50%', margin: '0 auto 20px', animation: 'spin 0.8s linear infinite' }} />
      <div style={{ fontSize: '15px', fontWeight: 700, color: C.white, marginBottom: 6 }}>{text || 'Processing...'}</div>
      <div style={{ fontSize: '12px', color: C.textMuted }}>This may take 10-30 seconds for complex documents</div>
    </div>
  );
}

function EmptyState({ icon, title, desc }) {
  return (
    <Card style={{ textAlign: 'center', padding: '48px 24px' }}>
      <div style={{ fontSize: '36px', marginBottom: 14 }}>{icon}</div>
      <div style={{ fontSize: '15px', fontWeight: 700, color: C.white, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: '13px', color: C.textMuted, lineHeight: 1.6, maxWidth: 400, margin: '0 auto' }}>{desc}</div>
    </Card>
  );
}

function SectionLabel({ children, color = C.accent }) {
  return <div style={{ fontSize: '10px', color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '2px', marginBottom: 6, fontFamily: FONTS.mono }}>{children}</div>;
}

// API Key Input Component
function ApiKeyInput({ apiKey, setApiKey }) {
  const [show, setShow] = useState(false);
  return (
    <Card style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: C.textSecondary, marginBottom: 4 }}>Claude API Key {apiKey ? <Badge color={C.accent}>Connected</Badge> : <Badge color={C.warning}>Not set — using demo mode</Badge>}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type={show ? 'text' : 'password'}
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="sk-ant-... (paste your Anthropic API key)"
            style={{ ...inputStyle, flex: 1, fontSize: '12px', padding: '8px 12px' }}
          />
          <button onClick={() => setShow(!show)} style={{ ...btnSecondary, padding: '8px 12px', fontSize: '11px' }}>
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════
// MODULE 1: DOCUMENT SCANNER
// ═══════════════════════════════════════════════════════════════
function DocumentScanner({ apiKey, onLoanExtracted }) {
  const [file, setFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [extractedText, setExtractedText] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const processFile = useCallback(async (f) => {
    setFile(f);
    setError(null);
    setAnalysis(null);

    // Step 1: Extract text
    setExtracting(true);
    try {
      const extracted = await extractTextFromPDF(f);
      setExtractedText(extracted);
      setExtracting(false);

      if (extracted.wordCount < 20) {
        setError('Could not extract meaningful text from this PDF. It may be a scanned image — try a text-based PDF.');
        return;
      }

      // Step 2: AI Analysis
      setAnalyzing(true);
      const result = await analyzeSanctionLetter(extracted.fullText, extracted.pageCount, apiKey);

      if (result.success) {
        setAnalysis(result.data);
        // Extract loan and push to portfolio
        const loan = result.data.loanDetails;
        if (loan && loan.sanctionAmount && onLoanExtracted) {
          const typeMap = { term_loan: 'term', cc_od: 'ccod', mudra_shishu: 'mudra', mudra_kishore: 'mudra', mudra_tarun: 'mudra', vehicle_loan: 'vehicle', equipment_finance: 'vehicle', working_capital: 'working', lap: 'term', dropline_od: 'ccod' };
          onLoanExtracted({
            type: typeMap[loan.type] || 'term',
            principal: loan.sanctionAmount,
            interestRate: loan.interestRate || loan.effectiveRate,
            tenureMonths: loan.tenureMonths,
            lender: result.data.lender?.name,
            source: 'document_scan',
          });
        }
      } else {
        setError(`AI analysis failed: ${result.error}. ${!apiKey ? 'Add your Claude API key above to enable real analysis.' : 'Check your API key and try again.'}`);
      }
      setAnalyzing(false);
    } catch (err) {
      setExtracting(false);
      setAnalyzing(false);
      setError(`Failed to process PDF: ${err.message}`);
    }
  }, [apiKey, onLoanExtracted]);

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); };

  if (extracting) return <Spinner text="Extracting text from PDF..." />;
  if (analyzing) return <Spinner text="AI analyzing loan document..." />;

  return (
    <div className="fade-up">
      {/* Upload Area */}
      {!analysis && (
        <>
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragOver ? C.accent : C.border}`,
              borderRadius: '16px', padding: '44px 24px', textAlign: 'center',
              cursor: 'pointer', transition: 'all 0.3s',
              background: dragOver ? C.accentDim : 'transparent',
              marginBottom: 16,
            }}
          >
            <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) processFile(e.target.files[0]); }} />
            <div style={{ fontSize: '36px', marginBottom: 14 }}>📄</div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: C.white, marginBottom: 6 }}>Drop your loan sanction letter here</div>
            <div style={{ fontSize: '12px', color: C.textMuted, marginBottom: 4 }}>PDF format • Any Indian bank or NBFC</div>
            <div style={{ fontSize: '11px', color: C.textDim }}>Sanction letters, loan agreements, facility letters, term sheets</div>
          </div>

          {error && (
            <Card style={{ borderLeft: `3px solid ${C.danger}`, marginBottom: 16 }}>
              <div style={{ fontSize: '13px', color: C.danger, fontWeight: 600, marginBottom: 4 }}>Analysis Failed</div>
              <div style={{ fontSize: '12px', color: C.textSecondary, lineHeight: 1.6 }}>{error}</div>
            </Card>
          )}

          {!apiKey && (
            <div style={{ textAlign: 'center', padding: '12px', fontSize: '12px', color: C.warning, background: C.warningDim, borderRadius: '10px', border: `1px solid ${C.warningBorder}` }}>
              ⚠️ No API key set. Add your Claude API key in settings above to enable real document analysis.
            </div>
          )}
        </>
      )}

      {/* Analysis Results */}
      {analysis && (
        <div className="fade-up">
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <SectionLabel>AI Document Analysis</SectionLabel>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: C.white, fontFamily: FONTS.display }}>{analysis.lender?.name || 'Loan Document'}</h3>
              <div style={{ fontSize: '12px', color: C.textMuted, marginTop: 4 }}>{file?.name} • {extractedText?.pageCount} pages • {extractedText?.wordCount.toLocaleString()} words analyzed</div>
            </div>
            <RiskBadge level={analysis.overallAssessment?.riskScore} />
          </div>

          {/* AI Summary */}
          <Card style={{ marginBottom: 14, borderLeft: `3px solid ${C.accent}` }}>
            <SectionLabel>AI Assessment</SectionLabel>
            <div style={{ fontSize: '14px', color: C.text, lineHeight: 1.8, marginBottom: 12 }}>{analysis.overallAssessment?.summary}</div>
            {analysis.overallAssessment?.topActions?.length > 0 && (
              <div>
                <div style={{ fontSize: '11px', color: C.accent, fontWeight: 700, marginBottom: 8 }}>IMMEDIATE ACTIONS:</div>
                {analysis.overallAssessment.topActions.map((a, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: '12px', color: C.text, lineHeight: 1.5 }}>
                    <span style={{ color: C.accent, fontWeight: 700, fontFamily: FONTS.mono, minWidth: 20 }}>{i + 1}.</span>
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Key Terms */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
            {[
              { label: 'Principal', value: analysis.loanDetails?.sanctionAmount ? formatINRFull(analysis.loanDetails.sanctionAmount) : '—', color: C.accent },
              { label: 'Interest Rate', value: analysis.loanDetails?.interestRate ? formatRate(analysis.loanDetails.interestRate) : '—', color: analysis.loanDetails?.interestRate > 12 ? C.danger : C.accent },
              { label: 'Tenure', value: analysis.loanDetails?.tenureMonths ? `${analysis.loanDetails.tenureMonths} mo` : '—', color: C.info },
              { label: 'Rate Type', value: analysis.loanDetails?.rateType?.replace(/_/g, ' ') || '—', color: C.purple },
              { label: 'EMI', value: analysis.loanDetails?.emiAmount ? formatINRFull(analysis.loanDetails.emiAmount) : '—', color: C.warning },
              { label: 'Processing Fee', value: analysis.fees?.processingFee?.percentage ? `${analysis.fees.processingFee.percentage}%` : analysis.fees?.processingFee?.amount ? formatINRFull(analysis.fees.processingFee.amount) : '—', color: C.textSecondary },
              { label: 'Effective Cost', value: analysis.overallAssessment?.effectiveCostOfLoan ? formatRate(analysis.overallAssessment.effectiveCostOfLoan) : '—', color: C.danger },
              { label: 'Hidden Costs', value: analysis.overallAssessment?.hiddenCostTotal ? formatINRFull(analysis.overallAssessment.hiddenCostTotal) : `${analysis.hiddenCosts?.length || 0} found`, color: C.danger },
            ].map((item, i) => (
              <div key={i} style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '8px', color: C.textDim, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4, fontFamily: FONTS.mono }}>{item.label}</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: item.color, fontFamily: FONTS.mono, wordBreak: 'break-all' }}>{item.value}</div>
              </div>
            ))}
          </div>

          {/* Critical Clauses */}
          {analysis.criticalClauses && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <Card style={{ borderLeft: `3px solid ${C.warning}` }}>
                <SectionLabel color={C.warning}>Prepayment Terms</SectionLabel>
                <div style={{ fontSize: '13px', color: C.text, lineHeight: 1.7 }}>
                  {analysis.criticalClauses.prepaymentPenalty?.details || 'Not found in document'}
                </div>
                {analysis.criticalClauses.prepaymentPenalty?.rbiViolationNote && (
                  <div style={{ marginTop: 8, padding: '8px 10px', background: C.dangerDim, borderRadius: '6px', border: `1px solid ${C.dangerBorder}`, fontSize: '11px', color: C.danger, lineHeight: 1.5 }}>
                    ⚖️ {analysis.criticalClauses.prepaymentPenalty.rbiViolationNote}
                  </div>
                )}
              </Card>
              <Card style={{ borderLeft: `3px solid ${C.info}` }}>
                <SectionLabel color={C.info}>Rate Reset Clause</SectionLabel>
                <div style={{ fontSize: '13px', color: C.text, lineHeight: 1.7 }}>
                  {analysis.criticalClauses.rateResetClause?.details || 'No reset clause found'}
                </div>
                {analysis.criticalClauses.rateResetClause?.spreadChangeAllowed && (
                  <div style={{ marginTop: 8, padding: '8px 10px', background: C.warningDim, borderRadius: '6px', border: `1px solid ${C.warningBorder}`, fontSize: '11px', color: C.warning }}>
                    ⚠️ Bank can change spread — your rate may increase beyond benchmark movement
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Cross Default */}
          {analysis.criticalClauses?.crossDefaultClause?.exists && (
            <Card style={{ marginBottom: 14, borderLeft: `3px solid ${C.danger}`, background: C.dangerDim }}>
              <SectionLabel color={C.danger}>🚨 Cross-Default Clause Detected</SectionLabel>
              <div style={{ fontSize: '13px', color: C.text, lineHeight: 1.7 }}>
                {analysis.criticalClauses.crossDefaultClause.details}
              </div>
              <div style={{ marginTop: 8, fontSize: '11px', color: C.danger, fontWeight: 600 }}>
                Severity: {analysis.criticalClauses.crossDefaultClause.severity?.toUpperCase()} — If you default on ANY other loan, this lender can recall this entire loan immediately.
              </div>
            </Card>
          )}

          {/* Risk Flags */}
          {analysis.riskFlags?.length > 0 && (
            <Card style={{ marginBottom: 14 }}>
              <SectionLabel color={C.danger}>Risk Flags ({analysis.riskFlags.length})</SectionLabel>
              {analysis.riskFlags.map((rf, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: i < analysis.riskFlags.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                  <Badge color={rf.severity === 'critical' ? C.danger : rf.severity === 'warning' ? C.warning : C.info}>{rf.severity}</Badge>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: C.text, lineHeight: 1.5 }}>{rf.flag}</div>
                    {rf.actionRequired && <div style={{ fontSize: '11px', color: C.accent, marginTop: 4 }}>→ {rf.actionRequired}</div>}
                  </div>
                </div>
              ))}
            </Card>
          )}

          {/* Opportunities */}
          {analysis.opportunities?.length > 0 && (
            <Card style={{ marginBottom: 14 }}>
              <SectionLabel color={C.accent}>Opportunities ({analysis.opportunities.length})</SectionLabel>
              {analysis.opportunities.map((opp, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: i < analysis.opportunities.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                  <span style={{ fontSize: '16px' }}>💡</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: C.text, lineHeight: 1.5 }}>{opp.opportunity}</div>
                    {opp.potentialSaving && <div style={{ fontSize: '11px', color: C.accent, fontWeight: 600, marginTop: 3 }}>Potential saving: {opp.potentialSaving}</div>}
                    {opp.actionRequired && <div style={{ fontSize: '11px', color: C.textSecondary, marginTop: 2 }}>Action: {opp.actionRequired}</div>}
                  </div>
                </div>
              ))}
            </Card>
          )}

          {/* Hidden Costs */}
          {analysis.hiddenCosts?.length > 0 && (
            <Card style={{ marginBottom: 14 }}>
              <SectionLabel color={C.warning}>Hidden Costs Found</SectionLabel>
              <div style={{ display: 'grid', gap: 6 }}>
                {analysis.hiddenCosts.map((hc, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: C.warningDim, borderRadius: '8px', border: `1px solid ${C.warningBorder}` }}>
                    <div>
                      <div style={{ fontSize: '12px', color: C.text }}>{hc.item}</div>
                      <div style={{ fontSize: '10px', color: C.textMuted }}>{hc.frequency}</div>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: C.warning, fontFamily: FONTS.mono }}>{hc.estimatedCost}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <button onClick={() => { setAnalysis(null); setFile(null); setExtractedText(null); setError(null); }} style={{ ...btnSecondary, width: '100%' }}>
            + Analyze Another Document
          </button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MODULE 2: LOAN PORTFOLIO
// ═══════════════════════════════════════════════════════════════
function LoanPortfolio({ loans, setLoans }) {
  const addLoan = (typeId) => {
    const defaults = { term: [1500000, 11.5, 60], ccod: [800000, 13.5, 12], mudra: [500000, 10, 36], vehicle: [1200000, 12, 48], working: [600000, 14, 24] };
    const [p, r, t] = defaults[typeId] || [1000000, 12, 36];
    setLoans([...loans, { type: typeId, principal: p, interestRate: r, tenureMonths: t, id: Date.now() }]);
  };
  const update = (idx, field, val) => { const n = [...loans]; n[idx] = { ...n[idx], [field]: Number(val) }; setLoans(n); };
  const remove = (idx) => setLoans(loans.filter((_, i) => i !== idx));

  const totals = {
    principal: loans.reduce((s, l) => s + (l.principal || 0), 0),
    interest: loans.reduce((s, l) => s + calcTotalInterest(l.principal, l.interestRate, l.tenureMonths), 0),
    emi: loans.reduce((s, l) => s + calcEMI(l.principal, l.interestRate, l.tenureMonths), 0),
  };

  return (
    <div className="fade-up">
      {loans.map((loan, idx) => {
        const lt = LOAN_TYPE_MAP[loan.type] || { label: loan.type, icon: '📋', color: C.info };
        const emi = calcEMI(loan.principal, loan.interestRate, loan.tenureMonths);
        const interest = calcTotalInterest(loan.principal, loan.interestRate, loan.tenureMonths);
        return (
          <Card key={loan.id || idx} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '20px' }}>{lt.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: C.white }}>{lt.label}</div>
                  <div style={{ fontSize: '11px', color: C.textMuted, fontFamily: FONTS.mono }}>
                    EMI {formatINRFull(emi)} • Interest {formatINRFull(interest)} • Total {formatINRFull(loan.principal + interest)}
                    {loan.lender && <span> • {loan.lender}</span>}
                    {loan.source === 'document_scan' && <Badge color={C.accent}>Scanned</Badge>}
                  </div>
                </div>
              </div>
              <button onClick={() => remove(idx)} style={{ background: C.dangerDim, border: `1px solid ${C.dangerBorder}`, color: C.danger, width: 28, height: 28, borderRadius: '8px', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              {[
                { label: 'Principal (₹)', field: 'principal', val: loan.principal },
                { label: 'Rate (% p.a.)', field: 'interestRate', val: loan.interestRate, step: '0.1' },
                { label: 'Tenure (months)', field: 'tenureMonths', val: loan.tenureMonths },
              ].map((f, fi) => (
                <div key={fi}>
                  <label style={{ fontSize: '9px', color: C.textDim, fontWeight: 700, display: 'block', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px', fontFamily: FONTS.mono }}>{f.label}</label>
                  <input type="number" step={f.step} value={f.val} onChange={e => update(idx, f.field, e.target.value)} style={inputStyle} />
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      {/* Add Loan Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12, marginBottom: 20 }}>
        {Object.entries(LOAN_TYPE_MAP).filter(([id]) => !loans.find(l => l.type === id)).map(([id, lt]) => (
          <button key={id} onClick={() => addLoan(id)} style={{ background: 'transparent', border: `1.5px dashed ${C.border}`, color: C.textMuted, padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', fontSize: '11px', fontWeight: 600, fontFamily: FONTS.body, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>{lt.icon}</span> + {lt.label}
          </button>
        ))}
      </div>

      {/* Totals */}
      {loans.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10, background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: '14px', padding: '18px' }}>
          <Stat label="Total Principal" value={formatINR(totals.principal)} color={C.info} />
          <Stat label="Total Interest" value={formatINR(totals.interest)} color={C.danger} />
          <Stat label="Monthly EMI" value={formatINRFull(totals.emi)} color={C.warning} />
          <Stat label="Total Payout" value={formatINR(totals.principal + totals.interest)} color={C.purple} />
        </div>
      )}

      {loans.length === 0 && <EmptyState icon="🧮" title="No loans added yet" desc="Add your business loans manually, or scan a sanction letter in the Document Scanner tab to auto-populate." />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MODULE 3: MARKET MATCHER
// ═══════════════════════════════════════════════════════════════
function MarketMatcher({ loans }) {
  const [cibil, setCibil] = useState(720);

  if (loans.length === 0) return <EmptyState icon="🏦" title="No loans to match" desc="Add loans in Portfolio tab or scan a document first. Market Matcher will find better offers for each loan." />;

  const allMatches = loans.map(loan => {
    const lt = LOAN_TYPE_MAP[loan.type] || { label: loan.type, icon: '📋' };
    const offers = findMatchingOffers(loan, cibil);
    return { loan, lt, offers };
  });

  const totalSavings = allMatches.reduce((s, m) => s + (m.offers[0]?.netSaving || 0), 0);
  const matchableLoans = allMatches.filter(m => m.offers.length > 0).length;

  return (
    <div className="fade-up">
      {/* CIBIL */}
      <Card style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: C.textSecondary }}>CIBIL Score Filter</div>
          <div style={{ fontSize: '10px', color: C.textDim }}>Adjusts which bank offers you qualify for</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input type="range" min="600" max="900" value={cibil} onChange={e => setCibil(Number(e.target.value))} style={{ width: 120, accentColor: C.accent }} />
          <span style={{ fontSize: '20px', fontWeight: 800, color: C.accent, fontFamily: FONTS.mono }}>{cibil}</span>
        </div>
      </Card>

      {/* Total Savings */}
      {totalSavings > 0 && (
        <Card style={{ marginBottom: 16, textAlign: 'center', background: C.accentDim, borderColor: C.accentBorder }} glow={C.accent}>
          <SectionLabel>Total Potential Savings</SectionLabel>
          <div style={{ fontSize: '34px', fontWeight: 900, color: C.accent, fontFamily: FONTS.display }}>{formatINRFull(totalSavings)}</div>
          <div style={{ fontSize: '12px', color: C.textMuted, marginTop: 4 }}>net of processing fees • {matchableLoans} of {loans.length} loans have better offers</div>
          <div style={{ fontSize: '10px', color: C.textDim, marginTop: 6 }}>Rates as of {MARKET_LAST_UPDATED} • Sources: Bank websites & published tariff sheets</div>
        </Card>
      )}

      {/* Per-loan matches */}
      {allMatches.map((match, mi) => (
        <div key={mi} style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: '18px' }}>{match.lt.icon}</span>
            <div>
              <span style={{ fontWeight: 700, fontSize: '14px', color: C.white }}>{match.lt.label}</span>
              <span style={{ fontSize: '12px', color: C.textMuted, marginLeft: 8, fontFamily: FONTS.mono }}>
                {formatINR(match.loan.principal)} @ {formatRate(match.loan.interestRate)}
                {match.loan.lender && ` • ${match.loan.lender}`}
              </span>
            </div>
          </div>

          {match.offers.length === 0 ? (
            <Card style={{ padding: '14px 18px' }}>
              <div style={{ fontSize: '12px', color: C.textMuted }}>
                {match.loan.interestRate < 10 ? 'Your rate is already competitive — no significantly better offers found.' : `No qualifying offers for CIBIL ${cibil}. Try increasing the score filter.`}
              </div>
            </Card>
          ) : (
            match.offers.slice(0, 3).map((offer, oi) => (
              <Card key={oi} style={{ marginBottom: 6, borderLeft: `3px solid ${oi === 0 ? C.accent : C.border}`, padding: '16px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      {oi === 0 && <Badge>Best Match</Badge>}
                      <span style={{ fontWeight: 700, fontSize: '14px', color: C.white }}>{offer.bank}</span>
                      <Badge color={offer.bankType === 'PSU' ? C.info : offer.bankType === 'NBFC' ? C.purple : C.warning}>{offer.bankType}</Badge>
                    </div>
                    <div style={{ fontSize: '12px', color: C.info, fontWeight: 600, marginBottom: 8 }}>{offer.scheme}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6, fontSize: '11px' }}>
                      <div><span style={{ color: C.textDim }}>New Rate</span><br /><span style={{ color: C.accent, fontWeight: 700, fontFamily: FONTS.mono }}>{formatRate(offer.rate)}</span><br /><span style={{ color: C.textDim, fontSize: '9px' }}>{offer.rateType?.replace(/_/g, ' ')}</span></div>
                      <div><span style={{ color: C.textDim }}>Processing</span><br /><span style={{ fontFamily: FONTS.mono, color: C.text }}>{offer.processingFee}</span><br /><span style={{ color: C.textDim, fontSize: '9px' }}>max {formatINR(offer.maxProcessingFee)}</span></div>
                      <div><span style={{ color: C.textDim }}>Prepayment</span><br /><span style={{ fontSize: '10px', color: C.text }}>{offer.prepayPenalty}</span></div>
                      <div><span style={{ color: C.textDim }}>Valid Till</span><br /><span style={{ color: C.warning, fontFamily: FONTS.mono }}>{offer.validTill}</span></div>
                    </div>
                    {offer.specialConditions && offer.specialConditions !== 'None' && (
                      <div style={{ marginTop: 8, fontSize: '10px', color: C.textMuted, fontStyle: 'italic' }}>Conditions: {offer.specialConditions}</div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', marginLeft: 16, minWidth: 100 }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: C.accent, fontFamily: FONTS.mono }}>{formatINR(offer.netSaving)}</div>
                    <div style={{ fontSize: '9px', color: C.textMuted }}>net saving</div>
                    <div style={{ fontSize: '10px', color: C.textDim, marginTop: 6, fontFamily: FONTS.mono }}>EMI ↓{formatINR(offer.monthlyBenefit)}/mo</div>
                    <div style={{ fontSize: '9px', color: C.textDim }}>Break-even: {offer.breakEvenMonths} mo</div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ))}

      <div style={{ fontSize: '10px', color: C.textDim, padding: '12px 0', lineHeight: 1.6 }}>
        Data sourced from published bank tariff sheets and SME lending portals. Actual eligibility and rates may vary based on business profile, relationship with bank, and collateral. Last updated: {MARKET_LAST_UPDATED}.
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MODULE 4: CASH FLOW OPTIMIZER
// ═══════════════════════════════════════════════════════════════
function CashFlowModule({ loans, apiKey }) {
  const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const presets = [
    { label: '🛍️ Retail/Trading', data: [350000, 300000, 250000, 200000, 180000, 280000, 400000, 500000, 550000, 380000, 320000, 420000] },
    { label: '🏗️ Manufacturing', data: [320000, 330000, 310000, 300000, 290000, 310000, 330000, 350000, 340000, 360000, 380000, 400000] },
    { label: '🌾 Agri-linked', data: [150000, 120000, 100000, 80000, 100000, 200000, 400000, 500000, 450000, 250000, 180000, 200000] },
    { label: '💻 Services/IT', data: [380000, 390000, 370000, 380000, 400000, 410000, 390000, 400000, 420000, 410000, 400000, 430000] },
  ];

  const [revenue, setRevenue] = useState(presets[0].data);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const totalEMI = loans.reduce((s, l) => s + calcEMI(l.principal, l.interestRate, l.tenureMonths), 0);
  const maxRev = Math.max(...revenue, 1);

  const analyze = async () => {
    setError(null);
    if (apiKey) {
      setLoading(true);
      const res = await optimizeCashFlow(loans, revenue, apiKey);
      setLoading(false);
      if (res.success) { setResult(res.data); }
      else { setError(res.error); generateOfflineResult(); }
    } else {
      generateOfflineResult();
    }
  };

  const generateOfflineResult = () => {
    const plan = revenue.map((rev, i) => {
      const surplus = rev - totalEMI;
      let action, actionType;
      if (surplus > 100000) {
        const best = [...loans].sort((a, b) => b.interestRate - a.interestRate)[0];
        const lt = LOAN_TYPE_MAP[best?.type];
        action = `Strong surplus. Prepay ~${formatINR(surplus * 0.6)} on ${lt?.label || 'highest-rate loan'} (${best?.interestRate}%). Keep ${formatINR(surplus * 0.4)} as buffer.`;
        actionType = 'PREPAY';
      } else if (surplus > 30000) {
        action = `Moderate surplus. Park in liquid fund or reduce CC/OD utilization. Below minimum prepayment threshold for most loans.`;
        actionType = 'PARK_LIQUID';
      } else if (surplus > 0) {
        action = `Tight month. Maintain EMI payments only. Preserve working capital.`;
        actionType = 'HOLD';
      } else {
        action = `⚠️ Negative by ${formatINRFull(Math.abs(surplus))}. Draw on CC/OD. Ensure no EMI bounce — penalties are typically 24% annualized.`;
        actionType = 'EMERGENCY';
      }
      return { month: MONTHS[i], revenue: rev, totalEMI, surplus, action, actionDetails: action, riskLevel: surplus < 0 ? 'danger' : surplus < 30000 ? 'tight' : 'safe', actionType: actionType || 'HOLD' };
    });

    const totalSurplus = plan.reduce((s, p) => s + Math.max(0, p.surplus), 0);
    setResult({
      monthlyPlan: plan,
      annualSummary: {
        totalSurplus,
        optimalPrepayTotal: Math.round(totalSurplus * 0.6),
        estimatedInterestSaved: Math.round(totalSurplus * 0.6 * 0.11),
        dangerMonths: plan.filter(p => p.riskLevel === 'danger').map(p => p.month),
        bestPrepayMonths: plan.filter(p => p.actionType === 'PREPAY').map(p => p.month),
        recommendation: `Deploy surplus cash in high-revenue months (${plan.filter(p => p.actionType === 'PREPAY').map(p => p.month).join(', ')}) toward your highest-rate loan. Maintain emergency buffer of ${formatINR(totalEMI * 2)} minimum. ${plan.filter(p => p.riskLevel === 'danger').length > 0 ? `Watch out for cash-tight months: ${plan.filter(p => p.riskLevel === 'danger').map(p => p.month).join(', ')} — arrange CC/OD headroom in advance.` : 'Cash flow is healthy across all months.'}`,
      },
    });
  };

  if (loans.length === 0) return <EmptyState icon="📊" title="Add loans first" desc="Cash Flow Optimizer needs your loan portfolio. Add loans in Portfolio tab or scan a sanction letter." />;
  if (loading) return <Spinner text="AI optimizing cash flow strategy..." />;

  const actionColor = { PREPAY: C.accent, PARK_LIQUID: C.info, REDUCE_OD: C.info, HOLD: C.warning, EMERGENCY: C.danger };

  return (
    <div className="fade-up">
      {/* Revenue Input */}
      <div style={{ marginBottom: 20 }}>
        <SectionLabel color={C.warning}>Monthly Revenue (FY 2025-26)</SectionLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14, marginTop: 8 }}>
          {presets.map((p, i) => (
            <button key={i} onClick={() => setRevenue(p.data)} style={{ ...btnSecondary, padding: '7px 14px', fontSize: '11px' }}>{p.label}</button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 80, marginBottom: 6 }}>
          {revenue.map((rev, i) => (
            <div key={i} style={{ flex: 1, height: `${(rev / maxRev) * 100}%`, minHeight: 4, background: `linear-gradient(180deg, ${rev - totalEMI < 0 ? C.danger : C.accent}60, ${rev - totalEMI < 0 ? C.danger : C.accent}15)`, borderRadius: '3px 3px 0 0', border: `1px solid ${rev - totalEMI < 0 ? C.dangerBorder : C.accentBorder}`, transition: 'height 0.3s' }} />
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 3 }}>
          {MONTHS.map((m, i) => (
            <div key={i}>
              <div style={{ fontSize: '8px', color: C.textDim, textAlign: 'center', marginBottom: 3, fontFamily: FONTS.mono }}>{m}</div>
              <input type="number" value={revenue[i]} onChange={e => { const n = [...revenue]; n[i] = Number(e.target.value) || 0; setRevenue(n); }} style={{ ...inputStyle, fontSize: '10px', padding: '6px 3px', textAlign: 'center' }} />
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'right', marginTop: 6, fontSize: '10px', color: C.textMuted, fontFamily: FONTS.mono }}>Monthly EMI load: {formatINRFull(totalEMI)}</div>
      </div>

      <button onClick={analyze} style={{ ...btnPrimary, width: '100%', marginBottom: 20, background: `linear-gradient(135deg, ${C.warning}, #e8a317)`, color: C.bg }}>
        {apiKey ? '🧠 AI Optimize Cash Flow' : '📊 Generate Cash Flow Plan'}
      </button>

      {error && <Card style={{ borderLeft: `3px solid ${C.danger}`, marginBottom: 16, padding: '14px' }}><div style={{ fontSize: '12px', color: C.danger }}>{error} — showing offline analysis instead.</div></Card>}

      {/* Results */}
      {result && (
        <div className="fade-up">
          {/* Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
            <Stat label="Annual Surplus" value={formatINR(result.annualSummary.totalSurplus)} color={C.accent} />
            <Stat label="Optimal Prepay" value={formatINR(result.annualSummary.optimalPrepayTotal)} color={C.info} />
            <Stat label="Interest Saved" value={formatINR(result.annualSummary.estimatedInterestSaved)} color={C.accent} />
            <Stat label="Danger Months" value={result.annualSummary.dangerMonths.length} color={result.annualSummary.dangerMonths.length > 0 ? C.danger : C.accent} />
          </div>

          {/* AI Recommendation */}
          <Card style={{ marginBottom: 16, borderLeft: `3px solid ${C.accent}` }}>
            <SectionLabel>Strategy Recommendation</SectionLabel>
            <div style={{ fontSize: '13px', color: C.text, lineHeight: 1.8 }}>{result.annualSummary.recommendation}</div>
          </Card>

          {/* Month by month */}
          <SectionLabel color={C.warning}>Month-by-Month Plan</SectionLabel>
          <div style={{ marginTop: 8 }}>
            {result.monthlyPlan.map((p, i) => {
              const col = actionColor[p.actionType] || actionColor[p.action] || C.warning;
              return (
                <Card key={i} style={{ marginBottom: 5, padding: '12px 16px', borderLeft: `3px solid ${col}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: C.white, fontFamily: FONTS.mono }}>{p.month}</span>
                        <Badge color={col}>{p.actionType || p.action}</Badge>
                        {p.riskLevel === 'danger' && <Badge color={C.danger}>⚠️ RISK</Badge>}
                      </div>
                      <div style={{ fontSize: '12px', color: C.text, lineHeight: 1.6 }}>{p.actionDetails || p.action}</div>
                    </div>
                    <div style={{ textAlign: 'right', marginLeft: 12, minWidth: 80 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: p.surplus >= 0 ? C.accent : C.danger, fontFamily: FONTS.mono }}>
                        {p.surplus >= 0 ? '+' : ''}{formatINR(p.surplus)}
                      </div>
                      <div style={{ fontSize: '9px', color: C.textDim }}>surplus</div>
                      <div style={{ fontSize: '9px', color: C.textDim, marginTop: 2 }}>Rev {formatINR(p.revenue)}</div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// LANDING PAGE
// ═══════════════════════════════════════════════════════════════
function Landing({ onStart }) {
  const [anim, setAnim] = useState(false);
  useEffect(() => { setTimeout(() => setAnim(true), 60); }, []);

  return (
    <div style={{ opacity: anim ? 1 : 0, transition: 'opacity 0.7s ease' }}>
      <div style={{ textAlign: 'center', padding: '52px 0 36px' }}>
        <Badge color={C.warning}>Early Access — Free</Badge>
        <h1 style={{ fontFamily: FONTS.display, fontSize: 'clamp(28px, 5.5vw, 46px)', fontWeight: 900, lineHeight: 1.15, color: C.white, margin: '18px 0', letterSpacing: '-0.5px' }}>
          Your loans have fine print.<br /><span style={{ color: C.accent }}>AI reads it. You save lakhs.</span>
        </h1>
        <p style={{ fontSize: '15px', color: C.textSecondary, maxWidth: 520, margin: '0 auto 24px', lineHeight: 1.7 }}>
          Upload sanction letters → AI extracts hidden clauses → matches against live bank offers → optimizes cash flow timing. No CA does all this. Now AI does.
        </p>
        <button onClick={onStart} style={{ ...btnPrimary, padding: '16px 36px', fontSize: '15px' }}>Start Free Analysis →</button>
        <p style={{ fontSize: '11px', color: C.textDim, marginTop: 12 }}>🔒 100% private. PDF text extracted in your browser. Only AI analysis uses API.</p>
      </div>

      {/* What AI does that humans can't */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 40 }}>
        {[
          { icon: '📄', title: 'Reads Sanction Letters', desc: 'Extracts every clause from your bank loan documents. Finds cross-default triggers, illegal prepayment penalties, rate reset traps, hidden fees — things a CA doesn\'t have time to check for 30 clients.', color: C.accent },
          { icon: '🏦', title: 'Matches Market Offers', desc: 'Your exact loan profile matched against 20+ current bank offers from SBI, HDFC, ICICI, Kotak and more. Filters by CIBIL, shows break-even months, calculates net savings after processing fees.', color: C.info },
          { icon: '📊', title: 'Optimizes Cash Flow', desc: 'Your seasonal revenue pattern + loan portfolio = month-by-month action plan. When to prepay, when to hold, which months are danger zones. No Excel model does this automatically.', color: C.warning },
        ].map((f, i) => (
          <Card key={i} style={{ borderTop: `3px solid ${f.color}` }}>
            <div style={{ fontSize: '28px', marginBottom: 12 }}>{f.icon}</div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: C.white, marginBottom: 8 }}>{f.title}</div>
            <div style={{ fontSize: '12px', color: C.textSecondary, lineHeight: 1.7 }}>{f.desc}</div>
          </Card>
        ))}
      </div>

      {/* Why not Excel */}
      <Card style={{ marginBottom: 40, borderLeft: `3px solid ${C.accent}` }}>
        <SectionLabel>Why can't a CA just use Excel?</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
          {[
            { q: 'CAs can calculate EMI', a: 'Yes. But they\'re not reading 15-page sanction letters clause-by-clause for every client, tracking 20 bank rate sheets weekly, or modelling seasonal cash flow against prepayment windows. That\'s days of work per client. AI does it in 60 seconds.' },
            { q: 'BankBazaar already exists', a: 'BankBazaar sells new loans. We optimize the ones you already have. Finding a cross-default clause in your sanction letter that could sink your business — no aggregator does that.' },
            { q: 'How accurate is the AI?', a: 'We use Claude AI for document analysis — the same AI used by Fortune 500 companies for legal document review. Numbers are extracted from your actual document, not assumed.' },
            { q: 'Is my data safe?', a: 'PDF text extraction happens 100% in your browser using pdf.js. Only the extracted text is sent to Claude\'s API for analysis. We never store your documents or data.' },
          ].map((item, i) => (
            <div key={i}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: C.white, marginBottom: 5 }}>{item.q}</div>
              <div style={{ fontSize: '12px', color: C.textSecondary, lineHeight: 1.7 }}>{item.a}</div>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ textAlign: 'center', padding: '28px 0 40px' }}>
        <button onClick={onStart} style={{ ...btnPrimary, padding: '14px 32px' }}>Try LoanSense Free →</button>
      </div>

      <div style={{ borderTop: `1px solid ${C.border}`, padding: '20px 0', textAlign: 'center', fontSize: '11px', color: C.textDim }}>
        <span style={{ fontWeight: 700, color: C.textMuted }}>LoanSense AI</span> — Built for Indian CAs and SMEs • © {new Date().getFullYear()} • Privacy-First
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
const TABS = [
  { id: 'scan', icon: '📄', label: 'Document Scanner' },
  { id: 'portfolio', icon: '🧮', label: 'Portfolio' },
  { id: 'market', icon: '🏦', label: 'Market Match' },
  { id: 'cashflow', icon: '📊', label: 'Cash Flow' },
];

export default function App() {
  const [page, setPage] = useState('landing');
  const [tab, setTab] = useState('scan');
  const [loans, setLoans] = useState([]);
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const addLoanFromScan = (loan) => {
    setLoans(prev => [...prev, { ...loan, id: Date.now() }]);
  };

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(175deg, ${C.bg} 0%, #0a1828 40%, ${C.bg} 100%)`, fontFamily: FONTS.body, color: C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&family=Fraunces:wght@700;800;900&display=swap" rel="stylesheet" />

      {page === 'landing' && (
        <div style={{ maxWidth: 880, margin: '0 auto', padding: '0 20px' }}>
          <div style={{ padding: '16px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '9px', background: `linear-gradient(135deg, ${C.accent}, #00b894)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 800, color: C.bg, fontFamily: FONTS.display, boxShadow: `0 4px 14px rgba(0,212,170,0.3)` }}>LS</div>
              <span style={{ fontWeight: 700, fontSize: '15px', color: C.white }}>Loan<span style={{ color: C.accent }}>Sense</span> <span style={{ fontSize: '10px', color: C.textDim, fontFamily: FONTS.mono }}>AI</span></span>
            </div>
            <button onClick={() => setPage('app')} style={{ ...btnSecondary, padding: '8px 16px', fontSize: '12px', color: C.accent, borderColor: C.accentBorder }}>Open Tool →</button>
          </div>
          <Landing onStart={() => setPage('app')} />
        </div>
      )}

      {page === 'app' && (
        <>
          {/* App Header */}
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${C.border}`, position: 'sticky', top: 0, zIndex: 100 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => setPage('landing')}>
              <div style={{ width: 30, height: 30, borderRadius: '8px', background: `linear-gradient(135deg, ${C.accent}, #00b894)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 800, color: C.bg, fontFamily: FONTS.display }}>LS</div>
              <span style={{ fontWeight: 700, fontSize: '14px', color: C.white }}>Loan<span style={{ color: C.accent }}>Sense</span></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {loans.length > 0 && <Badge>{loans.length} loan{loans.length > 1 ? 's' : ''}</Badge>}
              <button onClick={() => setShowSettings(!showSettings)} style={{ background: 'transparent', border: `1px solid ${C.border}`, borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', fontSize: '12px', color: showSettings ? C.accent : C.textMuted }}>
                ⚙️ {showSettings ? 'Hide' : 'Settings'}
              </button>
            </div>
          </div>

          <div style={{ maxWidth: 860, margin: '0 auto', padding: '16px 16px' }}>
            {/* Settings Panel */}
            {showSettings && <ApiKeyInput apiKey={apiKey} setApiKey={setApiKey} />}

            {/* Tab Bar */}
            <div style={{ display: 'flex', gap: 3, background: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: 3, marginBottom: 20 }}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)} style={{
                  flex: 1, padding: '11px 10px', border: 'none', borderRadius: '10px', cursor: 'pointer',
                  background: tab === t.id ? C.accentDim : 'transparent',
                  color: tab === t.id ? C.accent : C.textMuted,
                  fontSize: '12px', fontWeight: 700, fontFamily: FONTS.body, transition: 'all 0.2s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  borderBottom: tab === t.id ? `2px solid ${C.accent}` : '2px solid transparent',
                }}>
                  <span style={{ fontSize: '14px' }}>{t.icon}</span> {t.label}
                </button>
              ))}
            </div>

            {/* Content */}
            {tab === 'scan' && <DocumentScanner apiKey={apiKey} onLoanExtracted={addLoanFromScan} />}
            {tab === 'portfolio' && <LoanPortfolio loans={loans} setLoans={setLoans} />}
            {tab === 'market' && <MarketMatcher loans={loans} />}
            {tab === 'cashflow' && <CashFlowModule loans={loans} apiKey={apiKey} />}
          </div>
        </>
      )}
    </div>
  );
}
