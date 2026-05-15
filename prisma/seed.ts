import Database from 'better-sqlite3'
import { resolve } from 'path'
import { randomBytes } from 'crypto'

const dbPath = resolve(process.cwd(), 'dev.db')
const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

function cuid(): string {
  return 'c' + randomBytes(10).toString('hex')
}

const now = () => new Date().toISOString()
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day).toISOString()

// Clear existing data
console.log('🌱 Seeding UAE Fleet Management System...')
db.exec(`
  DELETE FROM FuelRecord;
  DELETE FROM MaintenanceRecord;
  DELETE FROM TollTransaction;
  DELETE FROM TrafficViolation;
  DELETE FROM VehicleAssignment;
  DELETE FROM Vehicle;
  DELETE FROM Driver;
`)

// === VEHICLES ===
const insertVehicle = db.prepare(`
  INSERT INTO Vehicle (id, plateNumber, make, model, year, color, type, status,
    registrationExpiry, insuranceExpiry, salikBalance, darbBalance, odometer, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)

const vehicleData = [
  { plate: 'Dubai A 12345', make: 'Toyota', model: 'Land Cruiser', year: 2023, color: 'White', type: 'suv', status: 'active', regExp: d(2026,5,25), insExp: d(2026,6,15), salik: 45, darb: 120, odo: 48200 },
  { plate: 'Dubai B 23456', make: 'Toyota', model: 'Prado', year: 2022, color: 'White', type: 'suv', status: 'active', regExp: d(2026,10,12), insExp: d(2026,9,30), salik: 320, darb: 200, odo: 62100 },
  { plate: 'Dubai C 34567', make: 'Toyota', model: 'Camry', year: 2024, color: 'Silver', type: 'sedan', status: 'active', regExp: d(2027,1,20), insExp: d(2027,2,10), salik: 180, darb: 95, odo: 21300 },
  { plate: 'Dubai D 45678', make: 'Toyota', model: 'Hilux', year: 2021, color: 'White', type: 'pickup', status: 'maintenance', regExp: d(2026,8,5), insExp: d(2026,7,18), salik: 75, darb: 0, odo: 91500 },
  { plate: 'Dubai E 56789', make: 'Toyota', model: 'Corolla', year: 2023, color: 'Gray', type: 'sedan', status: 'active', regExp: d(2026,11,3), insExp: d(2026,10,22), salik: 250, darb: 150, odo: 34800 },
  { plate: 'Dubai F 67890', make: 'Nissan', model: 'Patrol', year: 2022, color: 'White', type: 'suv', status: 'active', regExp: d(2026,6,1), insExp: d(2026,5,28), salik: 30, darb: 80, odo: 57300 },
  { plate: 'Dubai G 78901', make: 'Nissan', model: 'Sunny', year: 2023, color: 'White', type: 'sedan', status: 'active', regExp: d(2027,3,14), insExp: d(2027,2,28), salik: 400, darb: 200, odo: 18900 },
  { plate: 'Dubai H 89012', make: 'GMC', model: 'Yukon', year: 2023, color: 'Black', type: 'suv', status: 'active', regExp: d(2026,12,7), insExp: d(2026,11,30), salik: 550, darb: 300, odo: 29700 },
  { plate: 'Dubai I 90123', make: 'Ford', model: 'F-150', year: 2022, color: 'White', type: 'pickup', status: 'active', regExp: d(2027,4,22), insExp: d(2027,3,15), salik: 170, darb: 90, odo: 44100 },
  { plate: 'Dubai J 01234', make: 'Honda', model: 'Civic', year: 2024, color: 'Silver', type: 'sedan', status: 'active', regExp: d(2028,1,9), insExp: d(2028,1,5), salik: 280, darb: 140, odo: 8700 },
  { plate: 'Dubai K 11111', make: 'Mitsubishi', model: 'Pajero', year: 2021, color: 'White', type: 'suv', status: 'active', regExp: d(2026,7,19), insExp: d(2026,6,30), salik: 110, darb: 60, odo: 73400 },
  { plate: 'Dubai L 22222', make: 'Toyota', model: 'Hiace', year: 2022, color: 'White', type: 'van', status: 'active', regExp: d(2026,9,14), insExp: d(2026,8,25), salik: 220, darb: 0, odo: 87600 },
  { plate: 'Dubai M 33333', make: 'Mercedes-Benz', model: 'Vito', year: 2023, color: 'White', type: 'van', status: 'active', regExp: d(2026,11,28), insExp: d(2026,10,15), salik: 380, darb: 180, odo: 31200 },
  { plate: 'Dubai N 44444', make: 'Hyundai', model: 'Tucson', year: 2024, color: 'Gray', type: 'suv', status: 'active', regExp: d(2027,6,11), insExp: d(2027,5,20), salik: 490, darb: 250, odo: 12100 },
  { plate: 'Dubai P 55555', make: 'Chevrolet', model: 'Tahoe', year: 2022, color: 'Black', type: 'suv', status: 'inactive', regExp: d(2025,12,31), insExp: d(2025,11,30), salik: 20, darb: 0, odo: 98200 },
  { plate: 'AD 11111', make: 'Toyota', model: 'Land Cruiser', year: 2024, color: 'White', type: 'suv', status: 'active', regExp: d(2027,2,5), insExp: d(2027,1,20), salik: 0, darb: 420, odo: 15600 },
  { plate: 'AD 22222', make: 'Nissan', model: 'Patrol', year: 2023, color: 'White', type: 'suv', status: 'active', regExp: d(2026,8,17), insExp: d(2026,7,31), salik: 0, darb: 310, odo: 39400 },
  { plate: 'AD 33333', make: 'GMC', model: 'Sierra', year: 2022, color: 'White', type: 'pickup', status: 'active', regExp: d(2026,10,3), insExp: d(2026,9,15), salik: 0, darb: 55, odo: 64800 },
  { plate: 'AD 44444', make: 'Ford', model: 'Expedition', year: 2023, color: 'Black', type: 'suv', status: 'active', regExp: d(2027,1,18), insExp: d(2026,12,31), salik: 120, darb: 200, odo: 27300 },
  { plate: 'AD 55555', make: 'Toyota', model: 'Camry', year: 2023, color: 'Silver', type: 'sedan', status: 'active', regExp: d(2026,5,20), insExp: d(2026,5,18), salik: 60, darb: 140, odo: 52100 },
  { plate: 'AD 66666', make: 'Mitsubishi', model: 'Outlander', year: 2022, color: 'White', type: 'suv', status: 'active', regExp: d(2026,9,27), insExp: d(2026,8,31), salik: 0, darb: 80, odo: 71200 },
  { plate: 'AD 77777', make: 'Kia', model: 'Sportage', year: 2024, color: 'Gray', type: 'suv', status: 'active', regExp: d(2027,4,10), insExp: d(2027,3,22), salik: 0, darb: 350, odo: 9800 },
  { plate: 'AD 88888', make: 'Toyota', model: 'Fortuner', year: 2022, color: 'White', type: 'suv', status: 'maintenance', regExp: d(2026,7,6), insExp: d(2026,6,20), salik: 0, darb: 120, odo: 83600 },
  { plate: 'AD 99999', make: 'Isuzu', model: 'D-Max', year: 2022, color: 'White', type: 'pickup', status: 'active', regExp: d(2026,11,12), insExp: d(2026,10,5), salik: 0, darb: 90, odo: 68400 },
  { plate: 'AD 10101', make: 'Honda', model: 'CR-V', year: 2023, color: 'Blue', type: 'suv', status: 'active', regExp: d(2027,3,8), insExp: d(2027,2,14), salik: 0, darb: 230, odo: 24500 },
  { plate: 'SHJ 11111', make: 'Toyota', model: 'Corolla', year: 2022, color: 'White', type: 'sedan', status: 'active', regExp: d(2026,6,29), insExp: d(2026,6,10), salik: 160, darb: 0, odo: 59700 },
  { plate: 'SHJ 22222', make: 'Nissan', model: 'X-Trail', year: 2023, color: 'Silver', type: 'suv', status: 'active', regExp: d(2026,12,3), insExp: d(2026,11,15), salik: 290, darb: 0, odo: 38200 },
  { plate: 'SHJ 33333', make: 'Hyundai', model: 'Sonata', year: 2023, color: 'White', type: 'sedan', status: 'active', regExp: d(2027,2,17), insExp: d(2027,1,31), salik: 210, darb: 0, odo: 29100 },
  { plate: 'SHJ 44444', make: 'Toyota', model: 'Hilux', year: 2020, color: 'White', type: 'pickup', status: 'maintenance', regExp: d(2026,5,15), insExp: d(2026,4,30), salik: 40, darb: 0, odo: 112300 },
  { plate: 'SHJ 55555', make: 'MAN', model: 'TGS 18.440', year: 2021, color: 'White', type: 'truck', status: 'active', regExp: d(2026,8,22), insExp: d(2026,7,15), salik: 85, darb: 50, odo: 145800 },
]

const vIds: string[] = []
const insertVehicleStmt = db.prepare(`
  INSERT INTO Vehicle (id, plateNumber, make, model, year, color, type, status,
    registrationExpiry, insuranceExpiry, salikBalance, darbBalance, odometer, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
for (const v of vehicleData) {
  const id = cuid()
  vIds.push(id)
  insertVehicleStmt.run(id, v.plate, v.make, v.model, v.year, v.color, v.type, v.status,
    v.regExp, v.insExp, v.salik, v.darb, v.odo, now(), now())
}
console.log(`✅ Created ${vIds.length} vehicles`)

// === DRIVERS ===
const insertDriverStmt = db.prepare(`
  INSERT INTO Driver (id, name, employeeId, phone, email, licenseNumber, licenseExpiry,
    licenseCategory, nationality, status, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const driverData = [
  { name: 'Ahmed Al Mansoori', empId: 'EMP001', phone: '+971 50 123 4567', email: 'ahmed@fleet.ae', lic: 'DXB-LIC-001', licExp: d(2027,3,15), cat: 'light', nat: 'Emirati', status: 'active' },
  { name: 'Mohammed Al Rashidi', empId: 'EMP002', phone: '+971 55 234 5678', email: 'mohammed@fleet.ae', lic: 'DXB-LIC-002', licExp: d(2026,5,30), cat: 'heavy', nat: 'Emirati', status: 'active' },
  { name: 'Rajan Pillai', empId: 'EMP003', phone: '+971 52 345 6789', email: null, lic: 'DXB-LIC-003', licExp: d(2026,8,20), cat: 'light', nat: 'Indian', status: 'active' },
  { name: 'Suresh Kumar', empId: 'EMP004', phone: '+971 54 456 7890', email: null, lic: 'DXB-LIC-004', licExp: d(2027,1,10), cat: 'light', nat: 'Indian', status: 'active' },
  { name: 'Pradeep Singh', empId: 'EMP005', phone: '+971 56 567 8901', email: null, lic: 'DXB-LIC-005', licExp: d(2026,11,5), cat: 'light', nat: 'Indian', status: 'active' },
  { name: 'Vijay Nair', empId: 'EMP006', phone: '+971 50 678 9012', email: null, lic: 'AD-LIC-001', licExp: d(2027,6,18), cat: 'light', nat: 'Indian', status: 'active' },
  { name: 'Rajesh Sharma', empId: 'EMP007', phone: '+971 55 789 0123', email: null, lic: 'AD-LIC-002', licExp: d(2026,5,22), cat: 'heavy', nat: 'Indian', status: 'active' },
  { name: 'Anil Thomas', empId: 'EMP008', phone: '+971 52 890 1234', email: null, lic: 'SHJ-LIC-001', licExp: d(2026,9,11), cat: 'light', nat: 'Indian', status: 'active' },
  { name: 'Muhammad Bilal', empId: 'EMP009', phone: '+971 54 901 2345', email: null, lic: 'DXB-LIC-006', licExp: d(2027,4,27), cat: 'light', nat: 'Pakistani', status: 'active' },
  { name: 'Tariq Mahmood', empId: 'EMP010', phone: '+971 56 012 3456', email: null, lic: 'DXB-LIC-007', licExp: d(2026,10,9), cat: 'heavy', nat: 'Pakistani', status: 'active' },
  { name: 'Usman Ghani', empId: 'EMP011', phone: '+971 50 123 4568', email: null, lic: 'AD-LIC-003', licExp: d(2027,2,14), cat: 'light', nat: 'Pakistani', status: 'active' },
  { name: 'Asif Khan', empId: 'EMP012', phone: '+971 55 234 5679', email: null, lic: 'AD-LIC-004', licExp: d(2026,7,3), cat: 'light', nat: 'Pakistani', status: 'active' },
  { name: 'Imran Shaikh', empId: 'EMP013', phone: '+971 52 345 6780', email: null, lic: 'SHJ-LIC-002', licExp: d(2027,5,19), cat: 'light', nat: 'Pakistani', status: 'active' },
  { name: 'Carlos Reyes', empId: 'EMP014', phone: '+971 54 456 7891', email: null, lic: 'DXB-LIC-008', licExp: d(2027,8,7), cat: 'light', nat: 'Filipino', status: 'active' },
  { name: 'Michael Santos', empId: 'EMP015', phone: '+971 56 567 8902', email: null, lic: 'DXB-LIC-009', licExp: d(2026,12,24), cat: 'light', nat: 'Filipino', status: 'active' },
  { name: 'Romeo Cruz', empId: 'EMP016', phone: '+971 50 678 9013', email: null, lic: 'AD-LIC-005', licExp: d(2027,3,30), cat: 'heavy', nat: 'Filipino', status: 'active' },
  { name: 'Ahmed Hassan', empId: 'EMP017', phone: '+971 55 789 0124', email: null, lic: 'DXB-LIC-010', licExp: d(2026,6,16), cat: 'light', nat: 'Egyptian', status: 'active' },
  { name: 'Omar Ibrahim', empId: 'EMP018', phone: '+971 52 890 1235', email: null, lic: 'DXB-LIC-011', licExp: d(2027,9,2), cat: 'light', nat: 'Egyptian', status: 'active' },
  { name: 'Khalid Mostafa', empId: 'EMP019', phone: '+971 54 901 2346', email: null, lic: 'AD-LIC-006', licExp: d(2026,5,18), cat: 'heavy', nat: 'Egyptian', status: 'active' },
  { name: 'Md. Karim', empId: 'EMP020', phone: '+971 56 012 3457', email: null, lic: 'DXB-LIC-012', licExp: d(2027,7,25), cat: 'light', nat: 'Bangladeshi', status: 'active' },
  { name: 'Shahidul Islam', empId: 'EMP021', phone: '+971 50 123 4569', email: null, lic: 'SHJ-LIC-003', licExp: d(2026,11,13), cat: 'light', nat: 'Bangladeshi', status: 'active' },
  { name: 'Nguyen Van An', empId: 'EMP022', phone: '+971 55 234 5680', email: null, lic: 'DXB-LIC-013', licExp: d(2027,10,8), cat: 'light', nat: 'Vietnamese', status: 'active' },
  { name: 'Abdul Aziz Al Zaabi', empId: 'EMP023', phone: '+971 52 345 6781', email: null, lic: 'AD-LIC-007', licExp: d(2028,1,1), cat: 'heavy', nat: 'Emirati', status: 'active' },
  { name: 'Hasan Al Khoori', empId: 'EMP024', phone: '+971 54 456 7892', email: null, lic: 'AD-LIC-008', licExp: d(2027,11,20), cat: 'light', nat: 'Emirati', status: 'active' },
  { name: 'Anwar Ali', empId: 'EMP025', phone: '+971 56 567 8903', email: null, lic: 'SHJ-LIC-004', licExp: d(2026,8,6), cat: 'light', nat: 'Sri Lankan', status: 'inactive' },
]
const dIds: string[] = []
for (const dr of driverData) {
  const id = cuid()
  dIds.push(id)
  insertDriverStmt.run(id, dr.name, dr.empId, dr.phone, dr.email, dr.lic, dr.licExp, dr.cat, dr.nat, dr.status, now(), now())
}
console.log(`✅ Created ${dIds.length} drivers`)

// === VEHICLE ASSIGNMENTS ===
const insertAssignment = db.prepare(`
  INSERT INTO VehicleAssignment (id, vehicleId, driverId, startDate, createdAt)
  VALUES (?, ?, ?, ?, ?)
`)
const assignPairs = [
  [0,0],[1,1],[2,2],[4,3],[5,4],[6,5],[7,6],[8,7],[9,8],[10,9],
  [11,10],[12,11],[13,12],[15,13],[16,14],[17,15],[18,16],[19,17],
  [20,18],[21,19],[22,20],[24,21],[25,22],[26,23],[29,9],
]
for (const [vi, di] of assignPairs) {
  insertAssignment.run(cuid(), vIds[vi], dIds[di], d(2025,1,1), now())
}
console.log(`✅ Created ${assignPairs.length} assignments`)

// === TOLL TRANSACTIONS ===
const insertToll = db.prepare(`
  INSERT INTO TollTransaction (id, vehicleId, system, date, amount, location, balance, createdAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`)
const salikVehicleIdxs = [0,1,2,4,5,6,7,8,9,10,11,12,13,14,25,26,27,28,29]
const darbVehicleIdxs  = [15,16,17,18,19,20,21,22,23,24]
const salikLocs = ['Al Safa Gate','Garhoud Gate','Al Maktoum Gate','Al Mamzar Gate','Al Barsha Gate','Jebel Ali Gate']
const darbLocs  = ['Mussafah Gate','Shahama Gate','Bain Al Jessrain','Khalifa City Gate']
let tollCount = 0
for (let mo = 0; mo < 6; mo++) {
  const yr = mo < 7 ? 2025 : 2026
  const moNum = [11,12,1,2,3,4][mo]
  const finalYr = moNum <= 4 ? 2026 : 2025
  for (let i = 0; i < 5; i++) {
    const vi = salikVehicleIdxs[i % salikVehicleIdxs.length]
    insertToll.run(cuid(), vIds[vi], 'SALIK', new Date(finalYr, moNum-1, 2+(i*5)).toISOString(), -4, salikLocs[i%salikLocs.length], 100-(i*4), now())
    tollCount++
  }
  for (let i = 0; i < 4; i++) {
    const vi = darbVehicleIdxs[i % darbVehicleIdxs.length]
    insertToll.run(cuid(), vIds[vi], 'DARB', new Date(finalYr, moNum-1, 3+(i*6)).toISOString(), -4, darbLocs[i%darbLocs.length], 120-(i*4), now())
    tollCount++
  }
  // Top-ups
  insertToll.run(cuid(), vIds[0], 'SALIK', new Date(finalYr, moNum-1, 15).toISOString(), 200, null, 245, now())
  insertToll.run(cuid(), vIds[15], 'DARB', new Date(finalYr, moNum-1, 20).toISOString(), 200, null, 420, now())
  tollCount += 2
}
console.log(`✅ Created ${tollCount} toll transactions`)

// === TRAFFIC VIOLATIONS ===
const insertViolation = db.prepare(`
  INSERT INTO TrafficViolation (id, vehicleId, driverId, date, type, amount, status, authority, referenceNumber, paidAt, createdAt, updatedAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const violations = [
  { vi:0, di:0, date:d(2026,4,3), type:'Speeding', amt:600, status:'unpaid', auth:'Dubai Police', ref:'2026/DXB/001234', paid:null },
  { vi:2, di:2, date:d(2026,3,15), type:'Red Light', amt:800, status:'paid', auth:'Dubai Police', ref:'2026/DXB/001189', paid:d(2026,3,28) },
  { vi:5, di:4, date:d(2026,4,20), type:'Illegal Parking', amt:400, status:'unpaid', auth:'RTA', ref:'2026/RTA/000892', paid:null },
  { vi:7, di:6, date:d(2026,2,8), type:'Mobile Phone', amt:800, status:'paid', auth:'Dubai Police', ref:'2026/DXB/000756', paid:d(2026,2,20) },
  { vi:10, di:9, date:d(2026,4,11), type:'Speeding', amt:1000, status:'unpaid', auth:'Abu Dhabi Police', ref:'2026/AD/002145', paid:null },
  { vi:15, di:13, date:d(2026,1,25), type:'Seatbelt', amt:400, status:'paid', auth:'Abu Dhabi Police', ref:'2026/AD/001823', paid:d(2026,2,5) },
  { vi:17, di:15, date:d(2026,3,7), type:'Lane Violation', amt:600, status:'contested', auth:'Abu Dhabi Police', ref:'2026/AD/001934', paid:null },
  { vi:19, di:17, date:d(2026,4,28), type:'Wrong Turn', amt:500, status:'unpaid', auth:'Sharjah Police', ref:'2026/SHJ/000341', paid:null },
  { vi:25, di:22, date:d(2026,4,5), type:'Speeding', amt:600, status:'unpaid', auth:'Dubai Police', ref:'2026/DXB/001678', paid:null },
  { vi:29, di:9, date:d(2026,3,22), type:'Illegal Parking', amt:400, status:'paid', auth:'Dubai Police', ref:'2026/DXB/001512', paid:d(2026,4,1) },
  { vi:3, di:null, date:d(2026,2,14), type:'Red Light', amt:800, status:'unpaid', auth:'Dubai Police', ref:'2026/DXB/001044', paid:null },
  { vi:11, di:10, date:d(2026,1,9), type:'Speeding', amt:600, status:'paid', auth:'Dubai Police', ref:'2026/DXB/000634', paid:d(2026,1,20) },
  { vi:22, di:20, date:d(2026,4,16), type:'Mobile Phone', amt:800, status:'unpaid', auth:'Abu Dhabi Police', ref:'2026/AD/002289', paid:null },
  { vi:26, di:23, date:d(2025,12,3), type:'Seatbelt', amt:400, status:'paid', auth:'Sharjah Police', ref:'2025/SHJ/000891', paid:d(2025,12,15) },
  { vi:1, di:1, date:d(2026,5,2), type:'Speeding', amt:1000, status:'unpaid', auth:'Dubai Police', ref:'2026/DXB/001890', paid:null },
]
for (const v of violations) {
  insertViolation.run(cuid(), vIds[v.vi], v.di !== null ? dIds[v.di] : null,
    v.date, v.type, v.amt, v.status, v.auth, v.ref, v.paid, now(), now())
}
console.log(`✅ Created ${violations.length} traffic violations`)

// === MAINTENANCE RECORDS ===
const insertMaint = db.prepare(`
  INSERT INTO MaintenanceRecord (id, vehicleId, type, date, nextDueDate, nextDueMileage, cost, description, vendor, odometer, createdAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const maint = [
  { vi:0, type:'Oil Change', date:d(2026,2,10), ndd:d(2026,8,10), ndm:53000, cost:350, desc:'5W-30 full synthetic', vendor:'Al Nasr Garage', odo:45000 },
  { vi:1, type:'Full Service', date:d(2026,1,15), ndd:d(2026,7,15), ndm:72000, cost:1200, desc:'Major 60k service', vendor:'Toyota Service Center', odo:62000 },
  { vi:2, type:'Tire Rotation', date:d(2026,3,20), ndd:d(2026,9,20), ndm:null, cost:120, desc:null, vendor:'Bridgestone UAE', odo:21000 },
  { vi:3, type:'Repair', date:d(2026,5,5), ndd:null, ndm:null, cost:2800, desc:'Transmission repair', vendor:'Al Futtaim Garage', odo:91200 },
  { vi:4, type:'Oil Change', date:d(2026,4,1), ndd:d(2026,10,1), ndm:null, cost:280, desc:null, vendor:'Quick Lube DXB', odo:34500 },
  { vi:5, type:'Brake Service', date:d(2026,2,28), ndd:d(2027,2,28), ndm:null, cost:650, desc:'Front pads and rotors replaced', vendor:'Nissan Service', odo:55000 },
  { vi:6, type:'A/C Service', date:d(2026,3,15), ndd:d(2027,3,15), ndm:null, cost:400, desc:null, vendor:'Cool Air UAE', odo:18700 },
  { vi:7, type:'Full Service', date:d(2025,12,10), ndd:d(2026,6,10), ndm:null, cost:1500, desc:null, vendor:'GMC Service Center', odo:25000 },
  { vi:8, type:'Tire Replacement', date:d(2026,1,22), ndd:null, ndm:null, cost:1800, desc:'4x new tires', vendor:'Michelin UAE', odo:43500 },
  { vi:9, type:'Oil Change', date:d(2026,4,15), ndd:d(2026,10,15), ndm:null, cost:250, desc:null, vendor:'Honda Service', odo:8500 },
  { vi:10, type:'Inspection', date:d(2026,3,5), ndd:d(2027,3,5), ndm:null, cost:180, desc:null, vendor:'RTA Inspection', odo:72800 },
  { vi:11, type:'Oil Change', date:d(2026,2,20), ndd:d(2026,8,20), ndm:null, cost:320, desc:null, vendor:'Toyota Service', odo:85000 },
  { vi:15, type:'Full Service', date:d(2026,4,10), ndd:d(2026,10,10), ndm:null, cost:1800, desc:'15k service', vendor:'Toyota AD', odo:15000 },
  { vi:16, type:'Brake Service', date:d(2026,1,30), ndd:null, ndm:null, cost:750, desc:null, vendor:'Nissan AD', odo:38000 },
  { vi:17, type:'Oil Change', date:d(2026,3,25), ndd:d(2026,9,25), ndm:null, cost:300, desc:null, vendor:'GMC AD Service', odo:64000 },
  { vi:18, type:'Tire Rotation', date:d(2026,4,8), ndd:d(2026,10,8), ndm:null, cost:120, desc:null, vendor:'Goodyear UAE', odo:27000 },
  { vi:19, type:'A/C Service', date:d(2026,5,1), ndd:d(2027,5,1), ndm:null, cost:380, desc:'Gas refill', vendor:'Cool Car UAE', odo:51500 },
  { vi:25, type:'Oil Change', date:d(2026,4,20), ndd:d(2026,10,20), ndm:null, cost:280, desc:null, vendor:'Quick Lube SHJ', odo:59200 },
  { vi:26, type:'Full Service', date:d(2026,2,14), ndd:d(2026,8,14), ndm:null, cost:950, desc:null, vendor:'Nissan SHJ', odo:37500 },
  { vi:29, type:'Inspection', date:d(2026,3,30), ndd:d(2027,3,30), ndm:null, cost:220, desc:'Annual heavy vehicle inspection', vendor:'Sharjah Transport', odo:145000 },
]
for (const m of maint) {
  insertMaint.run(cuid(), vIds[m.vi], m.type, m.date, m.ndd, m.ndm, m.cost, m.desc, m.vendor, m.odo, now())
}
console.log(`✅ Created ${maint.length} maintenance records`)

// === FUEL RECORDS ===
const insertFuel = db.prepare(`
  INSERT INTO FuelRecord (id, vehicleId, driverId, date, liters, costPerLiter, totalCost, odometer, station, createdAt)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const stations = ['ADNOC','Enoc','Emarat','Total Energies','ADNOC']
const activeVehicleIdxs = vehicleData.map((v,i) => v.status === 'active' ? i : -1).filter(i => i >= 0)
const months = [[2025,11],[2025,12],[2026,1],[2026,2],[2026,3],[2026,4]]
let fuelCount = 0
for (const [yr, mo] of months) {
  for (let vi = 0; vi < Math.min(activeVehicleIdxs.length, 25); vi++) {
    const vIdx = activeVehicleIdxs[vi]
    const driverIdx = assignPairs.find(([v]) => v === vIdx)?.[1]
    const fills = 2 + (vi % 2)
    for (let f = 0; f < fills; f++) {
      const liters = parseFloat((40 + (vi % 30) + (f * 5)).toFixed(1))
      const costPerLiter = parseFloat((2.63 + Math.floor(vi / 5) * 0.06).toFixed(2))
      const totalCost = parseFloat((liters * costPerLiter).toFixed(2))
      insertFuel.run(
        cuid(), vIds[vIdx],
        driverIdx !== undefined ? dIds[driverIdx] : null,
        new Date(yr, mo - 1, 3 + f * 12).toISOString(),
        liters, costPerLiter, totalCost,
        vehicleData[vIdx].odo - ((months.indexOf([yr,mo])) * 2000) + (f * 1200),
        stations[vi % stations.length],
        now()
      )
      fuelCount++
    }
  }
}
console.log(`✅ Created ${fuelCount} fuel records`)

db.close()
console.log('\n🎉 Seed complete!')
console.log(`  • 30 Vehicles (Dubai A/B/..., AD, SHJ plates)`)
console.log(`  • 25 Drivers (Emirati, Indian, Pakistani, Filipino, Egyptian, Bangladeshi)`)
console.log(`  • ${tollCount} Toll Transactions (Salik + Darb)`)
console.log(`  • ${violations.length} Traffic Violations (paid, unpaid, contested)`)
console.log(`  • ${maint.length} Maintenance Records`)
console.log(`  • ${fuelCount} Fuel Records`)
