# US Federal Tax Rules Reference

Source data for the Heritage Calculator financial engine. All calculations must use these values as defaults (configurable by user).

---

## Annual Gift Tax Exclusion
- **Default:** $19,000 per donor per recipient per year (2025 & 2026)
- Married couples: $38,000 per recipient via gift splitting
- Unlimited exclusions: medical expenses (paid directly to provider), tuition (paid directly to institution)

## Lifetime Gift/Estate Tax Exemption
- **Default:** $13,990,000 (2025), $15,000,000 (2026, permanent under OBBBA)
- Unified credit: shared between lifetime gifts and estate at death
- Gifts exceeding annual exclusion consume lifetime exemption
- Formula: `remaining_exemption = lifetime_exemption - cumulative_taxable_gifts`

## Estate Tax Rates (Progressive Bracket Schedule)

| Taxable Amount | Rate |
|---|---|
| $0 - $10,000 | 18% |
| $10,001 - $20,000 | 20% |
| $20,001 - $40,000 | 22% |
| $40,001 - $60,000 | 24% |
| $60,001 - $80,000 | 26% |
| $80,001 - $100,000 | 28% |
| $100,001 - $150,000 | 30% |
| $150,001 - $250,000 | 32% |
| $250,001 - $500,000 | 34% |
| $500,001 - $750,000 | 37% |
| $750,001 - $1,000,000 | 39% |
| Over $1,000,000 | 40% |

Effective rate on large estates approaches but never reaches 40%.
Taxable estate = gross_estate - deductions - remaining_lifetime_exemption

## Step-Up in Basis vs Carryover Basis

**Inheritance (step-up):** Asset basis resets to fair market value at death. ALL unrealized gains are eliminated. Heirs pay zero capital gains on pre-death appreciation.

**Gift (carryover):** Asset basis = donor's original cost basis. Recipient pays capital gains tax on full appreciation (current_value - donor_cost_basis) when sold.

**Key tradeoff formula:**
- Estate tax saved by gifting: `gift_amount * marginal_estate_tax_rate`
- Capital gains cost from carryover: `(gift_value - cost_basis) * recipient_capital_gains_rate`
- Net benefit = estate_tax_saved - capital_gains_cost

## Capital Gains Tax Rates (Long-term, 2025)

| Filing Status | 0% Rate | 15% Rate | 20% Rate |
|---|---|---|---|
| Single | Up to $48,350 | $48,351-$533,400 | Over $533,400 |
| Married Filing Jointly | Up to $96,700 | $96,701-$600,050 | Over $600,050 |

Plus 3.8% Net Investment Income Tax (NIIT) on investment income for:
- Single filers with MAGI > $200,000
- Married filing jointly with MAGI > $250,000

## Federal Income Tax Brackets (2025)

| Rate | Single | Married Filing Jointly |
|---|---|---|
| 10% | $0-$11,925 | $0-$23,850 |
| 12% | $11,926-$48,475 | $23,851-$96,950 |
| 22% | $48,476-$103,350 | $96,951-$206,700 |
| 24% | $103,351-$197,300 | $206,701-$394,600 |
| 32% | $197,301-$250,525 | $394,601-$501,050 |
| 35% | $250,526-$626,350 | $501,051-$751,600 |
| 37% | Over $626,350 | Over $751,600 |

## Generation-Skipping Transfer (GST) Tax

- **Rate:** 40% flat
- **Exemption:** $13,990,000 (2025) / $15,000,000 (2026) -- mirrors estate exemption
- Applies to transfers to "skip persons" (grandchildren when parents are alive)
- Applied ON TOP of gift/estate tax for generation-skipping transfers
- Formula: `gst_tax = transfer_amount * 0.40` (after GST exemption exhausted)
