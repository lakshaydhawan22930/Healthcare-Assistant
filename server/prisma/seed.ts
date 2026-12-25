import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const pw = () => bcrypt.hashSync("password123", 10);

const SPECIALTY_MAP: Record<string, string> = {
  "chest pain": "Cardiologist",
  palpitations: "Cardiologist",
  breathless: "Pulmonologist",
  cough: "Pulmonologist",
  wheezing: "Pulmonologist",
  fever: "General Physician",
  fatigue: "General Physician",
  headache: "Neurologist",
  dizziness: "Neurologist",
  numbness: "Neurologist",
  "joint pain": "Orthopedist",
  "back pain": "Orthopedist",
  fracture: "Orthopedist",
  rash: "Dermatologist",
  acne: "Dermatologist",
  "stomach pain": "Gastroenterologist",
  nausea: "Gastroenterologist",
  diarrhea: "Gastroenterologist",
  "sugar high": "Endocrinologist",
  thyroid: "Endocrinologist",
};

async function main() {
  console.log("Resetting data...");
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.patientSummary.deleteMany(),
    prisma.prescription.deleteMany(),
    prisma.appointment.deleteMany(),
    prisma.medication.deleteMany(),
    prisma.medicalRecord.deleteMany(),
    prisma.doctorAvailability.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.expoPushToken.deleteMany(),
    prisma.doctor.deleteMany(),
    prisma.patientProfile.deleteMany(),
    prisma.user.deleteMany(),
    prisma.specialtyMap.deleteMany(),
  ]);

  await prisma.specialtyMap.createMany({
    data: Object.entries(SPECIALTY_MAP).map(([keyword, specialty]) => ({ keyword, specialty })),
  });

  // ---------- Doctors ----------
  const doctorSeed = [
    { name: "Dr. Anjali Rao", email: "anjali.rao@meditrack.dev", specialty: "Cardiologist", hospital: "Fortis Hospital", city: "Bengaluru", state: "Karnataka", area: "Bannerghatta Road", rating: 4.8, fee: 800 },
    { name: "Dr. Vikram Menon", email: "vikram.menon@meditrack.dev", specialty: "General Physician", hospital: "Apollo Clinic", city: "Bengaluru", state: "Karnataka", area: "Koramangala", rating: 4.6, fee: 500 },
    { name: "Dr. Priya Sharma", email: "priya.sharma@meditrack.dev", specialty: "Endocrinologist", hospital: "Manipal Hospital", city: "Bengaluru", state: "Karnataka", area: "HAL Airport Road", rating: 4.7, fee: 900 },
    { name: "Dr. Rahul Nair", email: "rahul.nair@meditrack.dev", specialty: "Pulmonologist", hospital: "Narayana Health", city: "Bengaluru", state: "Karnataka", area: "Whitefield", rating: 4.5, fee: 750 },
    { name: "Dr. Sneha Iyer", email: "sneha.iyer@meditrack.dev", specialty: "Dermatologist", hospital: "Skin & Care Clinic", city: "Bengaluru", state: "Karnataka", area: "Indiranagar", rating: 4.9, fee: 600 },
  ];

  const doctors = [];
  for (const d of doctorSeed) {
    const user = await prisma.user.create({
      data: {
        role: "doctor",
        email: d.email,
        name: d.name,
        phone: "+91 90000 00000",
        passwordHash: pw(),
        doctor: {
          create: {
            name: d.name,
            specialty: d.specialty,
            hospital: d.hospital,
            city: d.city,
            state: d.state,
            area: d.area,
            rating: d.rating,
            consultationFee: d.fee,
            verified: true,
            bio: `${d.specialty} at ${d.hospital}, ${d.area}.`,
            availability: {
              create: [1, 2, 3, 4, 5].map((weekday) => ({
                weekday,
                startTime: "09:00",
                endTime: "13:00",
                slotMinutes: 30,
              })),
            },
          },
        },
      },
      include: { doctor: true },
    });
    doctors.push(user.doctor!);
  }

  // ---------- Patients ----------
  const patientSeed = [
    {
      name: "Ramesh Kumar",
      email: "ramesh.kumar@meditrack.dev",
      age: 54,
      bloodGroup: "B+",
      allergies: ["penicillin"],
      familyHistory: [
        { condition: "type 2 diabetes", relation: "father" },
        { condition: "hypertension", relation: "mother" },
      ],
      chronicConditions: [
        { name: "hypertension", since: "2019", controlled: true },
        { name: "type 2 diabetes", since: "2021", controlled: false },
      ],
      records: [
        { type: "past_illness", title: "Appendicitis", recordDate: "2015-04-10", details: { outcome: "resolved, laparoscopic appendectomy" } },
        { type: "lab_report", title: "HbA1c", recordDate: "2026-07-10", details: { value: "7.8%", flag: "high" } },
        { type: "vaccination", title: "COVID-19 (2 doses + booster)", recordDate: "2022-01-15", details: {} },
      ],
      medications: [
        { name: "Amlodipine", dosage: "5mg", frequency: "OD", startDate: "2019-06-01" },
        { name: "Metformin", dosage: "500mg", frequency: "BD", startDate: "2021-03-01" },
      ],
    },
    {
      name: "Fatima Sheikh",
      email: "fatima.sheikh@meditrack.dev",
      age: 32,
      bloodGroup: "O+",
      allergies: ["sulfa drugs"],
      familyHistory: [{ condition: "asthma", relation: "sibling" }],
      chronicConditions: [{ name: "asthma", since: "2008", controlled: true }],
      records: [
        { type: "hospitalization", title: "Asthma exacerbation", recordDate: "2023-11-02", details: { nights: 2, outcome: "discharged stable" } },
        { type: "lab_report", title: "CBC", recordDate: "2026-08-05", details: { hemoglobin: "12.1 g/dL", flag: "normal" } },
      ],
      medications: [
        { name: "Salbutamol inhaler", dosage: "100mcg", frequency: "PRN", startDate: "2008-01-01" },
        { name: "Budesonide inhaler", dosage: "200mcg", frequency: "BD", startDate: "2019-05-01" },
      ],
    },
    {
      name: "Arjun Reddy",
      email: "arjun.reddy@meditrack.dev",
      age: 27,
      bloodGroup: "A+",
      allergies: [],
      familyHistory: [{ condition: "coronary artery disease", relation: "grandfather" }],
      chronicConditions: [],
      records: [
        { type: "surgery", title: "ACL reconstruction (right knee)", recordDate: "2024-02-20", details: { outcome: "full recovery, physiotherapy completed" } },
      ],
      medications: [],
    },
  ];

  for (const p of patientSeed) {
    await prisma.user.create({
      data: {
        role: "patient",
        email: p.email,
        name: p.name,
        phone: "+91 98000 00000",
        passwordHash: pw(),
        patientProfile: {
          create: {
            name: p.name,
            age: p.age,
            bloodGroup: p.bloodGroup,
            allergies: p.allergies,
            familyHistory: p.familyHistory,
            chronicConditions: p.chronicConditions,
            medicalRecords: {
              create: p.records.map((r) => ({
                type: r.type as any,
                title: r.title,
                recordDate: new Date(r.recordDate),
                details: r.details,
              })),
            },
            medications: {
              create: p.medications.map((m) => ({
                name: m.name,
                dosage: m.dosage,
                frequency: m.frequency,
                startDate: new Date(m.startDate),
                isActive: true,
                prescribedByDoctorId: doctors[0].id,
              })),
            },
          },
        },
      },
    });
  }

  // ---------- Admin ----------
  await prisma.user.create({
    data: {
      role: "admin",
      email: "admin@meditrack.dev",
      name: "MediTrack Admin",
      passwordHash: pw(),
    },
  });

  // ---------- Backfill human-readable IDs ----------
  // (seed inserts don't go through auth.service.register(), so do it here instead)
  const code = (id: number, createdAt: Date) =>
    `${String(id).padStart(4, "0")}-${String(createdAt.getMonth() + 1).padStart(2, "0")}-${String(createdAt.getFullYear()).slice(-2)}`;

  for (const d of await prisma.doctor.findMany({ select: { id: true, createdAt: true } })) {
    await prisma.doctor.update({ where: { id: d.id }, data: { code: code(d.id, d.createdAt) } });
  }
  for (const p of await prisma.patientProfile.findMany({ select: { id: true, createdAt: true } })) {
    await prisma.patientProfile.update({ where: { id: p.id }, data: { code: code(p.id, p.createdAt) } });
  }

  console.log("Seed complete.");
  console.log("  Patients:  ramesh.kumar@meditrack.dev / fatima.sheikh@meditrack.dev / arjun.reddy@meditrack.dev");
  console.log("  Doctors:   anjali.rao@meditrack.dev (+ 4 more)");
  console.log("  Admin:     admin@meditrack.dev");
  console.log("  Password:  password123  (all accounts)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
