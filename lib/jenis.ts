/** Bentuk baris tabel Supabase (public.*). Nama kolom mengikuti schema.sql ITLG Mobile. */
export type Peran = "praktikan" | "aslab" | "laboran" | "dosen";

export type Profil = {
  id: string;
  identifier: string;
  full_name: string;
  email: string;
  role: Peran;
  phone: string | null;
  avatar_url: string | null;
};

export type Praktikum = {
  id: string;
  code: string;
  name: string;
  semester: string;
  asisten_name: string;
  asisten_initials: string;
  room: string;
  jadwal_daftar: string;
  jadwal_detail: string;
  jam: string;
  total_meetings: number;
  modul_title: string;
  modul_desc: string;
  materi_title: string;
  materi_file: string;
  tugas_title: string;
  tugas_deadline: string;
  pre_test_title: string;
  sort_order: number;
};

export type Berkas = { name: string; meta: string; path?: string };

export type Pertemuan = {
  id: string;
  course_id: string;
  meeting_number: number;
  module_title: string;
  date_label: string;
  description: string;
  materi_title: string;
  materi_file: string;
  tugas_title: string;
  tugas_deadline: string;
  kuis_title: string;
  kuis_durasi: number;
  attend_status: string;
  lampiran_json: Record<string, Berkas[]>;
};

export type Tugas = {
  course_id: string;
  meeting_number: number;
  user_identifier: string;
  user_name: string;
  files_json: Berkas[];
  repo_url: string;
  note: string;
  status: "submitted" | "graded" | "cancelled";
  score: number | null;
  feedback: string | null;
  updated_at: string;
};

export type Kuis = {
  course_id: string;
  meeting_number: number;
  user_identifier: string;
  user_name: string;
  answers_json: Record<string, number>;
  score: number;
  correct_count: number;
  wrong_count: number;
  duration_seconds: number;
  violation_count: number;
  auto_submitted_by_violation: boolean;
  submitted_at: string;
};

export type Soal = {
  course_id: string;
  meeting_number: number;
  position: number;
  question: string;
  options: string[];
  answer_index: number | null;
};

export type Rating = {
  course_id: string;
  asisten_name: string;
  user_identifier: string;
  rating_materi: number;
  rating_penjelasan: number;
  rating_waktu: number;
  rating_kesigapan: number;
  comment: string;
};

export type Sesi = {
  id: string;
  course_id: string;
  meeting_number: number;
  lab_name: string;
  lat: number;
  lng: number;
  radius_m: number;
  allow_qr: boolean;
  allow_button: boolean;
  require_signature: boolean;
  duration_minutes: number;
  status: "active" | "closed";
  qr_token: string | null;
  qr_expires_at: string | null;
  started_by: string;
  started_at: string;
};

export type StatusHadir = "hadir" | "izin" | "alpa" | "pending";

export type Presensi = {
  course_id: string;
  meeting_number: number;
  user_identifier: string;
  user_name: string;
  status: StatusHadir;
  method: "qr" | "location" | "manual" | "izin";
  note: string;
  lat: number | null;
  lng: number | null;
  distance_m: number | null;
  has_signature: boolean;
  updated_by: string | null;
  recorded_at: string;
};

export type Izin = {
  id: string;
  course_id: string;
  meeting_number: number;
  user_identifier: string;
  user_name: string;
  leave_type: string;
  pertemuan_label: string;
  note: string;
  file_name: string | null;
  desk_number: number | null;
  status: 0 | 1 | 2;
  decided_by: string | null;
  decision_history_json: Record<string, unknown>[];
  created_at: string;
};

export type Lab = { id: string; name: string; building_floor: string; capacity: number; lat: number; lng: number; radius_m: number };

export type Meja = {
  lab_name: string;
  desk_number: number;
  pc_code: string;
  row_num: number;
  col_num: number;
  spec: string;
  status: "available" | "taken" | "broken";
  booked_by_user_id: string | null;
  booked_by_name: string | null;
  booked_at: string | null;
  session_key: string;
};

export type Tiket = {
  ticket_code: string;
  lab_name: string;
  desk_number: number | null;
  pc_code: string | null;
  icon: string;
  category: string;
  title: string;
  description: string;
  reporter_id: string | null;
  reporter_name: string;
  reporter_role: string;
  photo_name: string;
  photo_url: string | null;
  status: 0 | 1 | 2;
  handling_note: string;
  status_history_json: { status: string; note: string; updated_at: string }[];
  created_at: string;
  updated_at: string;
};

export type Software = { lab_name: string; software_name: string; version: string; target_scope: string; icon: string; is_installed: boolean };

export type Jadwal = {
  id: string;
  course_id: string;
  course_name: string;
  kelas: string;
  day_index: number;
  day_short: string;
  start_time: string;
  end_time: string;
  room: string;
  asisten: string;
};

export type Pengumuman = {
  id: string;
  course_id: string | null;
  category: 1 | 2 | 3;
  tag: string;
  tag_red: boolean;
  title: string;
  body: string;
  author: string;
  old_schedule: string | null;
  new_schedule: string | null;
  room: string | null;
  created_at: string;
};

export type PinjamRuang = {
  id: string;
  tag: string;
  lab_name: string;
  title: string;
  date_label: string;
  time_range: string;
  requester_initials: string;
  requester_name: string;
  requester_role: string;
  reason: string;
  status: "menunggu" | "disetujui" | "ditolak";
  rejection_note: string | null;
  schedule_id: string | null;
  created_at: string;
};

export type Shift = {
  id: string;
  day_index: number;
  day_label: string;
  shift_label: string;
  course_name: string;
  time_range: string;
  room: string;
  asisten_name: string;
  asisten_initials: string;
  partner_name: string;
  attendance_status: "hadir" | "terlambat" | "belum";
  attendance_date: string | null;
  check_in_time: string | null;
  discipline_pct: number;
};

export type TukarShift = {
  swap_code: string;
  requester_id: string | null;
  requester_name: string;
  requester_initials: string;
  target_name: string;
  target_initials: string;
  from_shift_id: string | null;
  from_shift_label: string;
  to_shift_id: string | null;
  to_shift_label: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  meta_note: string;
  created_at: string;
};

export type KodeAkses = { id: string; code: string; valid_until: string; generated_by: string; updated_at: string };

export type Validasi = {
  course_id: string;
  status: "draft" | "pending" | "revision_requested" | "validated";
  revision_part: string | null;
  revision_note: string | null;
  validated_by: string | null;
  updated_at: string;
};

export type Bobot = {
  course_id: string;
  tugas_pct: number;
  kuis_pct: number;
  uts_pct: number;
  uas_pct: number;
  presensi_pct: number;
  updated_by: string | null;
};

export type Sanggah = {
  id: string;
  course_id: string;
  modul: number;
  user_identifier: string;
  user_name: string;
  components_json: string[];
  reason: string;
  attachment_name: string | null;
  current_score: number;
  proposed_score: number;
  assistant_recommendation: string | null;
  rejection_reason: string | null;
  decided_by: string | null;
  status: "pending" | "recommended_approve" | "recommended_reject" | "approved" | "rejected" | "reviewed" | "resolved";
  created_at: string;
};

export type Arahan = {
  id: string;
  student_nim: string;
  student_name: string;
  assistant_name: string;
  followup_type: string;
  message: string;
  status: "pending" | "done";
  created_at: string;
};

export type Unduhan = { id: string; title: string; course_name: string; file_name: string; format: string; size_label: string; created_at: string };

export type Notifikasi = {
  id: string;
  target_role: Peran;
  target_user: string | null;
  icon: string;
  title: string;
  body: string;
  target_key: string;
  course_id: string | null;
  meeting_number: number | null;
  important: boolean;
  created_at: string;
};

export type SoalUjian = { text: string; options: string[]; answer?: number };

export type Ujian = {
  id: string;
  course_id: string;
  exam_kind: "uts" | "uas";
  exam_type: "pilgan" | "project";
  title: string;
  description: string;
  open_at: string;
  close_at: string;
  duration_minutes: number;
  max_files: number;
  max_file_size_mb: number;
  allowed_extensions: string[];
  allow_project_links: boolean;
  questions_json: SoalUjian[];
  created_by: string;
};

export type HasilUjian = {
  exam_id: string;
  course_id: string;
  exam_kind: "uts" | "uas";
  submission_type: "pilgan" | "project";
  user_identifier: string;
  user_name: string;
  answers_json: Record<string, number>;
  correct_count: number;
  wrong_count: number;
  duration_seconds: number;
  violation_count: number;
  auto_submitted_by_violation: boolean;
  project_name: string;
  files_json: Berkas[];
  github_url: string;
  figma_url: string;
  project_url: string;
  note: string;
  status: "submitted" | "graded";
  score: number | null;
  feedback: string | null;
  submitted_at: string;
};

export type Kunci = Record<string, Record<string, number>>;

export type Data = {
  courses: Praktikum[];
  meetings: Pertemuan[];
  tugas: Tugas[];
  kuis: Kuis[];
  soal: Soal[];
  ratings: Rating[];
  sesi: Sesi[];
  presensi: Presensi[];
  izin: Izin[];
  labs: Lab[];
  meja: Meja[];
  tiket: Tiket[];
  software: Software[];
  jadwal: Jadwal[];
  pengumuman: Pengumuman[];
  ruang: PinjamRuang[];
  shift: Shift[];
  tukar: TukarShift[];
  kode: KodeAkses[];
  validasi: Validasi[];
  bobot: Bobot[];
  sanggah: Sanggah[];
  arahan: Arahan[];
  unduhan: Unduhan[];
  notif: Notifikasi[];
  dibaca: { notification_id: string }[];
  ujian: Ujian[];
  hasil: HasilUjian[];
  kunci: Kunci;
  /** Token QR sebelum rotasi terakhir, per id sesi. */
  qrLama: Record<string, string>;
};
