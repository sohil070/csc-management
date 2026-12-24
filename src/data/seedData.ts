import type { CscDatabase, Customer, LedgerEntry, ServiceItem, Transaction } from '../types';

function daysAgoIso(daysAgo: number, hour = 11, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysAgoDateKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthsAgoDateKey(monthsAgo: number, dayOfMonth = 12): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dayOfMonth, maxDay));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthsAgoIso(monthsAgo: number, dayOfMonth = 14, hour = 12): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dayOfMonth, maxDay));
  d.setHours(hour, 30, 0, 0);
  return d.toISOString();
}

function txnIdForDate(iso: string, seq: number): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `TXN-${y}${m}${day}-${String(seq).padStart(4, '0')}`;
}

export function createSeedDatabase(): CscDatabase {
  const services: ServiceItem[] = [
    { id: 'SRV-001', name: 'Aadhaar Update (Address / Demographic)', category: 'Aadhaar Services', govtFee: 50, customerCharge: 50, description: 'Demographic update & acknowledgment slip', active: true },
    { id: 'SRV-002', name: 'PVC Aadhaar Card Print', category: 'Aadhaar Services', govtFee: 50, customerCharge: 50, description: 'Order official PVC card or lamination print', active: true },
    { id: 'SRV-003', name: 'New PAN Card Application (Form 49A)', category: 'PAN Card Services', govtFee: 107, customerCharge: 93, description: 'Fresh PAN card with e-PAN copy', active: true },
    { id: 'SRV-004', name: 'PAN Card Correction / Reprint', category: 'PAN Card Services', govtFee: 107, customerCharge: 93, description: 'Name, DOB, photo, or address update', active: true },
    { id: 'SRV-005', name: 'MP Online Exam / Portal Form', category: 'MP Online Services', govtFee: 100, customerCharge: 60, description: 'MPESB, University & MP Online portal forms', active: true },
    { id: 'SRV-006', name: 'Government Job Form Submission', category: 'Government Forms', govtFee: 100, customerCharge: 70, description: 'SSC, Railway, Police, Patwari & State forms', active: true },
    { id: 'SRV-007', name: 'MP Scholarship Portal Renewal', category: 'Scholarship Forms', govtFee: 0, customerCharge: 80, description: 'Post-matric & Gaon Ki Beti / Medhavi forms', active: true },
    { id: 'SRV-008', name: 'Ration Card Member Add / e-KYC', category: 'Ration Card Services', govtFee: 0, customerCharge: 50, description: 'Family member addition, update or slip', active: true },
    { id: 'SRV-009', name: 'Samagra ID e-KYC & Family Update', category: 'Samagra ID Services', govtFee: 0, customerCharge: 40, description: 'Samagra Aadhaar link, new ID, or print', active: true },
    { id: 'SRV-010', name: 'Ayushman Bharat Card Registration', category: 'Ayushman Card', govtFee: 0, customerCharge: 50, description: 'PM-JAY e-KYC and laminated card print', active: true },
    { id: 'SRV-011', name: 'Income Certificate (Lok Sewa)', category: 'Income / Caste / Domicile Certificate', govtFee: 40, customerCharge: 60, description: 'Online application and final print', active: true },
    { id: 'SRV-012', name: 'Caste / Domicile Certificate', category: 'Income / Caste / Domicile Certificate', govtFee: 40, customerCharge: 60, description: 'Digital signed certificate application', active: true },
    { id: 'SRV-013', name: 'AEPS Cash Withdrawal & Balance', category: 'Banking / AEPS Services', govtFee: 0, customerCharge: 30, description: 'Aadhaar enabled biometric withdrawal receipt', active: true },
    { id: 'SRV-014', name: 'Domestic Money Transfer (DMT)', category: 'Money Transfer', govtFee: 0, customerCharge: 50, description: 'IMPS/NEFT transfer service charge', active: true },
    { id: 'SRV-015', name: 'Electricity Bill Payment (MPMKVVCL)', category: 'Recharge & Bill Payment', govtFee: 0, customerCharge: 20, description: 'Online bill fetch, payment & receipt', active: true },
    { id: 'SRV-016', name: 'Mobile / DTH Recharge', category: 'Recharge & Bill Payment', govtFee: 0, customerCharge: 10, description: 'All telecom operators prepaid recharge', active: true },
    { id: 'SRV-017', name: 'Color Print / Document Scanning & Copy', category: 'Printing & Photocopy', govtFee: 0, customerCharge: 25, description: 'A4 color print, scan to PDF or photocopy bundle', active: true },
    { id: 'SRV-018', name: 'Passport Photo Set & Lamination', category: 'Other Services', govtFee: 0, customerCharge: 40, description: '8 passport photos or ID lamination', active: true },
  ];

  const customers: Customer[] = [
    { id: 'CUS-0001', name: 'Rajesh Verma', mobile: '9826145210', address: 'Main Bazaar, Murwas, Vidisha', aadhaarMasked: 'XXXX-XXXX-4821', createdAt: daysAgoIso(120), notes: 'Regular AEPS & bill payment customer' },
    { id: 'CUS-0002', name: 'Sunita Bai Kushwah', mobile: '9755320184', address: 'Ward 04, Near Shiv Mandir, Murwas', aadhaarMasked: 'XXXX-XXXX-7392', createdAt: daysAgoIso(95) },
    { id: 'CUS-0003', name: 'Deepak Sen', mobile: '8878123490', address: 'Bus Stand Road, Murwas', aadhaarMasked: 'XXXX-XXXX-1054', createdAt: daysAgoIso(74), notes: 'College student — scholarship & exam forms' },
    { id: 'CUS-0004', name: 'Mahesh Ahirwar', mobile: '9425678912', address: 'Village Berkhedi, Tehsil Lateri', aadhaarMasked: 'XXXX-XXXX-6620', createdAt: daysAgoIso(58) },
    { id: 'CUS-0005', name: 'Pooja Malviya', mobile: '7987456123', address: 'Old Post Office Lane, Murwas', createdAt: daysAgoIso(40) },
    { id: 'CUS-0006', name: 'Rameshwar Patidar', mobile: '9993214567', address: 'Panchayat Chowk, Murwas', aadhaarMasked: 'XXXX-XXXX-9183', createdAt: daysAgoIso(25) },
    { id: 'CUS-0007', name: 'Kavita Sharma', mobile: '9179004312', address: 'Hospital Road, Murwas', aadhaarMasked: 'XXXX-XXXX-3517', createdAt: daysAgoIso(12) },
    { id: 'CUS-0008', name: 'Vikas Lodhi', mobile: '8319450987', address: 'Station Road, Murwas', createdAt: daysAgoIso(3) },
  ];

  const todayMorning = daysAgoIso(0, 9, 40);
  const todayMid = daysAgoIso(0, 11, 10);
  const todayNoon = daysAgoIso(0, 12, 35);
  const todayAfternoon = daysAgoIso(0, 14, 15);
  const yesterday1 = daysAgoIso(1, 10, 30);
  const yesterday2 = daysAgoIso(1, 16, 15);
  const threeDaysAgo = daysAgoIso(3, 13, 20);
  const fiveDaysAgo = daysAgoIso(5, 11, 45);

  const transactions: Transaction[] = [
    // Today's transactions
    {
      id: txnIdForDate(todayMorning, 1),
      dateTime: todayMorning,
      customerId: 'CUS-0001',
      customerName: 'Rajesh Verma',
      customerMobile: '9826145210',
      serviceId: 'SRV-011',
      serviceName: 'Income Certificate (Lok Sewa)',
      serviceCategory: 'Income / Caste / Domicile Certificate',
      govtFee: 40,
      customerCharge: 60,
      totalAmount: 100,
      paymentMode: 'UPI',
      paymentStatus: 'Paid',
      operatorName: 'Sohil Kushwah',
      notes: 'Renewal for bank loan documentation',
    },
    {
      id: txnIdForDate(todayMid, 2),
      dateTime: todayMid,
      customerId: 'CUS-0003',
      customerName: 'Deepak Sen',
      customerMobile: '8878123490',
      serviceId: 'SRV-003',
      serviceName: 'New PAN Card Application (Form 49A)',
      serviceCategory: 'PAN Card Services',
      govtFee: 107,
      customerCharge: 93,
      totalAmount: 200,
      paymentMode: 'Cash',
      paymentStatus: 'Paid',
      operatorName: 'Sohil Kushwah',
      notes: 'e-PAN copy sent on WhatsApp',
    },
    {
      id: txnIdForDate(todayNoon, 3),
      dateTime: todayNoon,
      customerId: 'CUS-0005',
      customerName: 'Pooja Malviya',
      customerMobile: '7987456123',
      serviceId: 'SRV-007',
      serviceName: 'MP Scholarship Portal Renewal',
      serviceCategory: 'Scholarship Forms',
      govtFee: 0,
      customerCharge: 80,
      totalAmount: 80,
      paymentMode: 'Cash',
      paymentStatus: 'Pending',
      operatorName: 'Ankit Sharma',
      notes: 'Customer will settle after bank passbook copy',
    },
    {
      id: txnIdForDate(todayAfternoon, 4),
      dateTime: todayAfternoon,
      customerId: 'CUS-0008',
      customerName: 'Vikas Lodhi',
      customerMobile: '8319450987',
      serviceId: 'SRV-010',
      serviceName: 'Ayushman Bharat Card Registration',
      serviceCategory: 'Ayushman Card',
      govtFee: 0,
      customerCharge: 50,
      totalAmount: 50,
      paymentMode: 'UPI',
      paymentStatus: 'Paid',
      operatorName: 'Sohil Kushwah',
    },
    // Recent days
    {
      id: txnIdForDate(yesterday1, 1),
      dateTime: yesterday1,
      customerId: 'CUS-0002',
      customerName: 'Sunita Bai Kushwah',
      customerMobile: '9755320184',
      serviceId: 'SRV-009',
      serviceName: 'Samagra ID e-KYC & Family Update',
      serviceCategory: 'Samagra ID Services',
      govtFee: 0,
      customerCharge: 40,
      totalAmount: 40,
      paymentMode: 'Cash',
      paymentStatus: 'Paid',
      operatorName: 'Ankit Sharma',
    },
    {
      id: txnIdForDate(yesterday2, 2),
      dateTime: yesterday2,
      customerId: 'CUS-0004',
      customerName: 'Mahesh Ahirwar',
      customerMobile: '9425678912',
      serviceId: 'SRV-006',
      serviceName: 'Government Job Form Submission',
      serviceCategory: 'Government Forms',
      govtFee: 100,
      customerCharge: 70,
      totalAmount: 170,
      paymentMode: 'Bank',
      paymentStatus: 'Pending',
      operatorName: 'Sohil Kushwah',
      notes: 'Receipt issued; balance pending',
    },
    {
      id: txnIdForDate(threeDaysAgo, 1),
      dateTime: threeDaysAgo,
      customerId: 'CUS-0006',
      customerName: 'Rameshwar Patidar',
      customerMobile: '9993214567',
      serviceId: 'SRV-014',
      serviceName: 'Domestic Money Transfer (DMT)',
      serviceCategory: 'Money Transfer',
      govtFee: 0,
      customerCharge: 120,
      totalAmount: 120,
      paymentMode: 'UPI',
      paymentStatus: 'Paid',
      operatorName: 'Sohil Kushwah',
    },
    {
      id: txnIdForDate(fiveDaysAgo, 1),
      dateTime: fiveDaysAgo,
      customerId: 'CUS-0007',
      customerName: 'Kavita Sharma',
      customerMobile: '9179004312',
      serviceId: 'SRV-001',
      serviceName: 'Aadhaar Update (Address / Demographic)',
      serviceCategory: 'Aadhaar Services',
      govtFee: 50,
      customerCharge: 50,
      totalAmount: 100,
      paymentMode: 'Cash',
      paymentStatus: 'Paid',
      operatorName: 'Ankit Sharma',
    },
    // Historical monthly service revenue for rich 6-month chart
    { id: txnIdForDate(monthsAgoIso(1, 8), 1), dateTime: monthsAgoIso(1, 8), customerId: 'CUS-0001', customerName: 'Rajesh Verma', customerMobile: '9826145210', serviceId: 'SRV-005', serviceName: 'MP Online Exam / Portal Form', serviceCategory: 'MP Online Services', govtFee: 300, customerCharge: 450, totalAmount: 750, paymentMode: 'UPI', paymentStatus: 'Paid', operatorName: 'Sohil Kushwah', notes: 'Batch student portal filings' },
    { id: txnIdForDate(monthsAgoIso(1, 18), 2), dateTime: monthsAgoIso(1, 18), customerId: 'CUS-0006', customerName: 'Rameshwar Patidar', customerMobile: '9993214567', serviceId: 'SRV-013', serviceName: 'AEPS Cash Withdrawal & Balance', serviceCategory: 'Banking / AEPS Services', govtFee: 0, customerCharge: 640, totalAmount: 640, paymentMode: 'Cash', paymentStatus: 'Paid', operatorName: 'Sohil Kushwah', notes: 'Weekly AEPS commission batch' },
    { id: txnIdForDate(monthsAgoIso(2, 11), 1), dateTime: monthsAgoIso(2, 11), customerId: 'CUS-0003', customerName: 'Deepak Sen', customerMobile: '8878123490', serviceId: 'SRV-007', serviceName: 'MP Scholarship Portal Renewal', serviceCategory: 'Scholarship Forms', govtFee: 0, customerCharge: 880, totalAmount: 880, paymentMode: 'Cash', paymentStatus: 'Paid', operatorName: 'Ankit Sharma', notes: 'Monthly scholarship filings' },
    { id: txnIdForDate(monthsAgoIso(2, 22), 1), dateTime: monthsAgoIso(2, 22), customerId: 'CUS-0004', customerName: 'Mahesh Ahirwar', customerMobile: '9425678912', serviceId: 'SRV-003', serviceName: 'New PAN Card Application (Form 49A)', serviceCategory: 'PAN Card Services', govtFee: 321, customerCharge: 279, totalAmount: 600, paymentMode: 'UPI', paymentStatus: 'Paid', operatorName: 'Sohil Kushwah' },
    { id: txnIdForDate(monthsAgoIso(3, 14), 1), dateTime: monthsAgoIso(3, 14), customerId: 'CUS-0007', customerName: 'Kavita Sharma', customerMobile: '9179004312', serviceId: 'SRV-011', serviceName: 'Income Certificate (Lok Sewa)', serviceCategory: 'Income / Caste / Domicile Certificate', govtFee: 240, customerCharge: 360, totalAmount: 600, paymentMode: 'Bank', paymentStatus: 'Paid', operatorName: 'Sohil Kushwah' },
    { id: txnIdForDate(monthsAgoIso(4, 10), 1), dateTime: monthsAgoIso(4, 10), customerId: 'CUS-0002', customerName: 'Sunita Bai Kushwah', customerMobile: '9755320184', serviceId: 'SRV-010', serviceName: 'Ayushman Bharat Card Registration', serviceCategory: 'Ayushman Card', govtFee: 0, customerCharge: 550, totalAmount: 550, paymentMode: 'Cash', paymentStatus: 'Paid', operatorName: 'Ankit Sharma' },
    { id: txnIdForDate(monthsAgoIso(5, 16), 1), dateTime: monthsAgoIso(5, 16), customerId: 'CUS-0001', customerName: 'Rajesh Verma', customerMobile: '9826145210', serviceId: 'SRV-006', serviceName: 'Government Job Form Submission', serviceCategory: 'Government Forms', govtFee: 250, customerCharge: 420, totalAmount: 670, paymentMode: 'UPI', paymentStatus: 'Paid', operatorName: 'Sohil Kushwah' },
  ];

  const ledgerEntries: LedgerEntry[] = [
    // Today
    { id: 'INC-0001', type: 'income', date: daysAgoDateKey(0), category: 'Photocopy & Laminating Cash', title: 'Morning walk-in photocopy & print counter', amount: 340, paymentMode: 'Cash', notes: 'B&W copies and 2 ID laminations', createdAt: daysAgoIso(0, 13, 0) },
    { id: 'EXP-0001', type: 'expense', date: daysAgoDateKey(0), category: 'Paper & Supplies', title: 'A4 JK Copier Paper (1 ream)', amount: 260, paymentMode: 'Cash', notes: 'Purchased from Murwas stationers', createdAt: daysAgoIso(0, 10, 20) },
    // Recent month
    { id: 'EXP-0002', type: 'expense', date: daysAgoDateKey(2), category: 'Internet Bill', title: 'Broadband Fiber Monthly Plan', amount: 799, paymentMode: 'UPI', notes: '100 Mbps static line', createdAt: daysAgoIso(2, 15, 0) },
    { id: 'EXP-0003', type: 'expense', date: daysAgoDateKey(4), category: 'Electricity Bill', title: 'Shop Electricity Bill (MPMKVVCL)', amount: 1420, paymentMode: 'UPI', notes: 'Consumer No. 34109822', createdAt: daysAgoIso(4, 11, 30) },
    { id: 'INC-0002', type: 'income', date: daysAgoDateKey(3), category: 'Commission & Incentive', title: 'AEPS & DMT Monthly Bank Payout', amount: 2150, paymentMode: 'Bank', createdAt: daysAgoIso(3, 17, 15) },
    // Past months for rich monthly income vs expense comparison
    { id: 'INC-0003', type: 'income', date: monthsAgoDateKey(1, 20), category: 'Photocopy & Laminating Cash', title: 'Photocopy, scanning & typing total', amount: 3850, paymentMode: 'Cash', createdAt: monthsAgoIso(1, 20) },
    { id: 'EXP-0004', type: 'expense', date: monthsAgoDateKey(1, 5), category: 'Electricity Bill', title: 'Shop Electricity Bill', amount: 1380, paymentMode: 'UPI', createdAt: monthsAgoIso(1, 5) },
    { id: 'EXP-0005', type: 'expense', date: monthsAgoDateKey(1, 7), category: 'Internet Bill', title: 'Broadband Fiber Monthly Plan', amount: 799, paymentMode: 'UPI', createdAt: monthsAgoIso(1, 7) },
    { id: 'EXP-0006', type: 'expense', date: monthsAgoDateKey(1, 15), category: 'Toner & Ink', title: 'HP LaserJet Toner Refill', amount: 450, paymentMode: 'Cash', createdAt: monthsAgoIso(1, 15) },

    { id: 'INC-0004', type: 'income', date: monthsAgoDateKey(2, 19), category: 'Commission & Incentive', title: 'CSC VLE Incentive & Counter Cash', amount: 4200, paymentMode: 'Bank', createdAt: monthsAgoIso(2, 19) },
    { id: 'EXP-0007', type: 'expense', date: monthsAgoDateKey(2, 6), category: 'Electricity Bill', title: 'Shop Electricity Bill', amount: 1510, paymentMode: 'UPI', createdAt: monthsAgoIso(2, 6) },
    { id: 'EXP-0008', type: 'expense', date: monthsAgoDateKey(2, 9), category: 'Internet Bill', title: 'Broadband Fiber Monthly Plan', amount: 799, paymentMode: 'UPI', createdAt: monthsAgoIso(2, 9) },
    { id: 'EXP-0009', type: 'expense', date: monthsAgoDateKey(2, 18), category: 'Shop Rent', title: 'Shop Monthly Rent', amount: 2500, paymentMode: 'Cash', createdAt: monthsAgoIso(2, 18) },

    { id: 'INC-0005', type: 'income', date: monthsAgoDateKey(3, 14), category: 'Typing & Design Work', title: 'Hindi/English typing & resumes', amount: 3100, paymentMode: 'Cash', createdAt: monthsAgoIso(3, 14) },
    { id: 'EXP-0010', type: 'expense', date: monthsAgoDateKey(3, 8), category: 'Electricity Bill', title: 'Shop Electricity Bill', amount: 1290, paymentMode: 'UPI', createdAt: monthsAgoIso(3, 8) },
    { id: 'EXP-0011', type: 'expense', date: monthsAgoDateKey(3, 10), category: 'Internet Bill', title: 'Broadband Fiber Monthly Plan', amount: 799, paymentMode: 'UPI', createdAt: monthsAgoIso(3, 10) },

    { id: 'INC-0006', type: 'income', date: monthsAgoDateKey(4, 17), category: 'Commission & Incentive', title: 'Scholarship season counter cash', amount: 3900, paymentMode: 'Cash', createdAt: monthsAgoIso(4, 17) },
    { id: 'EXP-0012', type: 'expense', date: monthsAgoDateKey(4, 7), category: 'Equipment Maintenance', title: 'Thermal printer cable & service', amount: 650, paymentMode: 'Cash', createdAt: monthsAgoIso(4, 7) },
    { id: 'EXP-0013', type: 'expense', date: monthsAgoDateKey(4, 10), category: 'Electricity Bill', title: 'Shop Electricity Bill', amount: 1320, paymentMode: 'UPI', createdAt: monthsAgoIso(4, 10) },

    { id: 'INC-0007', type: 'income', date: monthsAgoDateKey(5, 16), category: 'Stationery Sale', title: 'Forms, folders & counter prints', amount: 2950, paymentMode: 'Cash', createdAt: monthsAgoIso(5, 16) },
    { id: 'EXP-0014', type: 'expense', date: monthsAgoDateKey(5, 9), category: 'Internet Bill', title: 'Broadband Fiber Monthly Plan', amount: 799, paymentMode: 'UPI', createdAt: monthsAgoIso(5, 9) },
    { id: 'EXP-0015', type: 'expense', date: monthsAgoDateKey(5, 14), category: 'Paper & Supplies', title: 'Bulk A4 & photo paper box', amount: 1180, paymentMode: 'Cash', createdAt: monthsAgoIso(5, 14) },
  ];

  return {
    version: 1,
    settings: {
      businessName: 'Sanskar Cyber Cafe',
      location: 'Murwas, Madhya Pradesh, India',
      contact: '8103195509',
      website: 'www.murwas.in',
      operators: ['Sohil Kushwah', 'Ankit Sharma'],
      receiptFooter: 'Thank you for visiting Sanskar Cyber Cafe. Please keep this slip for status reference.',
    },
    customers,
    services,
    transactions,
    ledgerEntries,
  };
}
