export interface SampleDatasetEntry {
  id: string;
  label: string;
  fileName: string;
  description: string;
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDatasetEntry[] = [
  {
    id: 'ecommerce-churn',
    label: 'E-Commerce Customer Churn (24 rows)',
    fileName: 'ecommerce_customer_retention.csv',
    description: 'Customer tenure, spend, support tickets, order frequency, and churn status.',
    csvContent: `customer_id,region,membership_tier,tenure_months,monthly_spend,orders_last_90d,support_tickets,avg_session_mins,last_login_date,churned
C1001,North America,Gold,34,245.50,12,0,18.4,2026-11-28,No
C1002,Europe,Silver,6,68.00,2,4,5.2,2026-09-14,Yes
C1003,North America,Bronze,12,92.30,4,1,9.8,2026-11-20,No
C1004,Asia Pacific,Gold,48,410.00,19,0,24.1,2026-12-01,No
C1005,Europe,Bronze,3,42.10,1,5,3.7,2026-08-05,Yes
C1006,North America,Silver,19,154.20,7,1,14.0,2026-11-25,No
C1007,Asia Pacific,Bronze,8,79.90,3,3,7.1,2026-10-10,Yes
C1008,North America,Gold,41,389.00,15,1,21.5,2026-11-30,No
C1009,Europe,Silver,15,,5,2,11.2,2026-11-12,No
C1010,North America,Bronze,4,51.00,1,4,4.5,2026-08-22,Yes
C1011,Asia Pacific,Gold,29,295.80,11,0,19.3,2026-11-27,No
C1012,Europe,Bronze,9,84.00,3,2,8.4,2026-10-19,Yes
C1013,North America,Silver,22,176.40,8,1,15.6,2026-11-26,No
C1014,Asia Pacific,Silver,11,118.00,4,3,8.9,2026-10-03,Yes
C1015,North America,Gold,52,512.00,22,0,27.0,2026-12-02,No
C1016,Europe,Silver,7,63.50,2,4,5.8,2026-09-09,Yes
C1017,North America,Bronze,16,134.90,6,1,12.7,2026-11-18,No
C1018,Asia Pacific,Gold,37,338.20,14,0,20.2,2026-11-29,No
C1019,Europe,Bronze,5,48.75,1,3,4.9,2026-09-01,Yes
C1020,North America,Silver,26,205.10,9,1,16.8,2026-11-24,No
C1021,Asia Pacific,Bronze,10,,3,2,7.9,2026-10-28,No
C1022,Europe,Gold,44,362.00,16,0,22.4,2026-12-01,No
C1023,North America,Bronze,2,35.00,1,6,3.1,2026-07-18,Yes
C1024,Asia Pacific,Silver,21,169.40,7,1,13.5,2026-11-21,No`,
  },
  {
    id: 'retail-sales',
    label: 'Retail Store Demand & Margin (20 rows)',
    fileName: 'retail_store_performance.csv',
    description: 'Store footfall, marketing spend, discount rate, inventory turnover, and monthly revenue.',
    csvContent: `store_code,city_tier,store_sqft,monthly_footfall,marketing_spend_usd,avg_discount_pct,staff_count,inventory_turnover,monthly_revenue_usd
ST01,Tier 1,4200,18500,12400,8.5,18,6.4,142000
ST02,Tier 2,2800,9800,5600,12.0,11,4.8,68500
ST03,Tier 1,5100,23400,16800,6.0,22,7.2,189000
ST04,Tier 3,1900,5200,2400,15.5,7,3.9,36200
ST05,Tier 2,3300,12600,7900,10.0,14,5.5,94000
ST06,Tier 1,4600,20100,14200,7.5,19,6.8,161500
ST07,Tier 3,2100,6100,3100,14.0,8,4.1,42800
ST08,Tier 2,3100,11400,6800,11.0,12,5.1,82900
ST09,Tier 1,5500,26800,19500,5.5,25,7.9,214000
ST10,Tier 2,2950,10300,6100,11.5,12,4.9,74200
ST11,Tier 3,1750,4700,2100,16.0,6,3.5,31900
ST12,Tier 1,4400,19200,13100,8.0,18,6.5,151000
ST13,Tier 2,3450,13200,8300,9.5,15,5.7,99800
ST14,Tier 3,2250,6700,3400,13.5,9,4.3,46500
ST15,Tier 1,4900,21900,15400,7.0,21,7.0,176000
ST16,Tier 2,3000,10800,,10.5,13,5.0,78400
ST17,Tier 3,2000,5600,2700,15.0,7,3.8,39100
ST18,Tier 1,5300,25100,18200,6.5,24,7.6,202000
ST19,Tier 2,3200,11900,7200,10.0,13,5.3,87600
ST20,Tier 3,1850,4950,2300,15.5,6,3.7,34400`,
  },
];
