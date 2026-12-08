import { supabase } from './supabase'

export type Profile = { display_name: string; plan: 'free' | 'pro'; message_template: string }
export type Student = {
  id: string
  name: string
  subject: string
  level: string
  goal: string
  share_token: string
  share_enabled: boolean
  created_at: string
}
export type StudentOverview = {
  id: string
  name: string
  subject: string
  level: string
  card_count: number
  last_date: string | null
  last_worked_on: string | null
  last_next_step: string | null
}
export type Contact = { parent_name: string; phone: string }
export type Note = { id: string; title: string; body: string; created_at: string }
export type Lesson = {
  id: string
  student_id: string
  lesson_date: string
  worked_on: string
  win: string
  next_step: string
  private_note: string
  share_token: string
  share_enabled: boolean
}
export type LessonInput = Pick<Lesson, 'lesson_date' | 'worked_on' | 'win' | 'next_step' | 'private_note'>
export type SharedRow = {
  student_name: string
  subject: string
  instructor: string | null
  lesson_date: string | null
  worked_on: string | null
  win: string | null
  next_step: string | null
}

type Res<T> = { data: T | null; error: { message: string } | null }

/** Returns the data, or throws if the request failed or returned nothing. */
function check<T>(res: Res<T>): T {
  if (res.error) throw res.error
  if (res.data === null) throw new Error('empty_response')
  return res.data
}
/** For single-row lookups where "no row" is a normal answer. */
function maybe<T>(res: Res<T>): T | null {
  if (res.error) throw res.error
  return res.data
}
/** For writes that return nothing. */
function ok(res: { error: { message: string } | null }): void {
  if (res.error) throw res.error
}

const STUDENT_COLS = 'id,name,subject,level,goal,share_token,share_enabled,created_at'
const LESSON_COLS = 'id,student_id,lesson_date,worked_on,win,next_step,private_note,share_token,share_enabled'

// ---- profile
export async function getProfile(): Promise<Profile> {
  return check(await supabase.from('profiles').select('display_name,plan,message_template').single())
}
export async function updateProfile(patch: { display_name?: string; message_template?: string }) {
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('not_authenticated')
  ok(await supabase.from('profiles').update(patch).eq('id', u.user.id))
}

// ---- students
export async function listStudents(): Promise<Student[]> {
  return check(await supabase.from('students').select(STUDENT_COLS).order('name'))
}
export async function getStudent(id: string): Promise<Student | null> {
  return maybe(await supabase.from('students').select(STUDENT_COLS).eq('id', id).maybeSingle())
}
export async function createStudent(name: string, subject: string): Promise<Student> {
  return check(await supabase.from('students').insert({ name, subject }).select(STUDENT_COLS).single())
}
export async function listOverview(): Promise<StudentOverview[]> {
  return check(
    await supabase.from('student_overview').select('id,name,subject,level,card_count,last_date,last_worked_on,last_next_step').order('name'),
  )
}
export async function updateStudent(id: string, patch: { name: string; subject: string; level: string; goal: string }) {
  ok(await supabase.from('students').update(patch).eq('id', id))
}

// ---- parent contact (private; never returned by the public parent-link functions)
export async function getContact(studentId: string): Promise<Contact | null> {
  return maybe(await supabase.from('parent_contacts').select('parent_name,phone').eq('student_id', studentId).maybeSingle())
}
export async function saveContact(studentId: string, c: Contact) {
  ok(await supabase.from('parent_contacts').upsert({ student_id: studentId, ...c }, { onConflict: 'student_id' }))
}
export async function deleteContact(studentId: string) {
  ok(await supabase.from('parent_contacts').delete().eq('student_id', studentId))
}

// ---- topic notes
export async function listNotes(studentId: string): Promise<Note[]> {
  return check(
    await supabase.from('student_notes').select('id,title,body,created_at').eq('student_id', studentId).order('created_at', { ascending: false }),
  )
}
export async function createNote(studentId: string, title: string, body: string): Promise<Note> {
  return check(await supabase.from('student_notes').insert({ student_id: studentId, title, body }).select('id,title,body,created_at').single())
}
export async function updateNote(id: string, title: string, body: string) {
  ok(await supabase.from('student_notes').update({ title, body }).eq('id', id))
}
export async function deleteNote(id: string) {
  ok(await supabase.from('student_notes').delete().eq('id', id))
}

export async function deleteStudent(id: string) {
  ok(await supabase.from('students').delete().eq('id', id))
}
export async function setStudentShare(id: string, share_enabled: boolean) {
  ok(await supabase.from('students').update({ share_enabled }).eq('id', id))
}
export async function rotateStudentToken(id: string): Promise<string> {
  return check(await supabase.rpc('rotate_student_token', { p_student: id }))
}

// ---- lessons
export async function listLessons(studentId: string): Promise<Lesson[]> {
  return check(
    await supabase.from('lessons').select(LESSON_COLS).eq('student_id', studentId)
      .order('lesson_date', { ascending: false }).order('created_at', { ascending: false }),
  )
}
export async function getLesson(id: string): Promise<Lesson | null> {
  return maybe(await supabase.from('lessons').select(LESSON_COLS).eq('id', id).maybeSingle())
}
export async function createLesson(studentId: string, input: LessonInput): Promise<Lesson> {
  return check(await supabase.from('lessons').insert({ student_id: studentId, ...input }).select(LESSON_COLS).single())
}
export async function updateLesson(id: string, input: LessonInput) {
  ok(await supabase.from('lessons').update(input).eq('id', id))
}
export async function deleteLesson(id: string) {
  ok(await supabase.from('lessons').delete().eq('id', id))
}
export async function setLessonShare(id: string, share_enabled: boolean) {
  ok(await supabase.from('lessons').update({ share_enabled }).eq('id', id))
}
export async function rotateLessonToken(id: string): Promise<string> {
  return check(await supabase.rpc('rotate_lesson_token', { p_lesson: id }))
}

// ---- public (parents)
export async function getSharedCard(token: string): Promise<SharedRow[]> {
  return check(await supabase.rpc('get_shared_card', { p_token: token }))
}
export async function getSharedProgress(token: string): Promise<SharedRow[]> {
  return check(await supabase.rpc('get_shared_progress', { p_token: token }))
}

// ---- account
export async function exportMyData() {
  const [profile, students, lessons, contacts, notes] = await Promise.all([
    supabase.from('profiles').select('display_name,plan,message_template,created_at'),
    supabase.from('students').select('id,name,subject,level,goal,created_at'),
    supabase.from('lessons').select('id,student_id,lesson_date,worked_on,win,next_step,private_note,created_at'),
    supabase.from('parent_contacts').select('student_id,parent_name,phone'),
    supabase.from('student_notes').select('id,student_id,title,body,created_at'),
  ])
  return {
    exported_at: new Date().toISOString(),
    profile: check(profile),
    students: check(students),
    lessons: check(lessons),
    parent_contacts: check(contacts),
    student_notes: check(notes),
  }
}
export async function deleteMyAccount() {
  ok(await supabase.rpc('delete_my_account'))
  await supabase.auth.signOut()
}

// ---- links
export const cardUrl = (token: string) => `${window.location.origin}/c/${token}`
export const progressUrl = (token: string) => `${window.location.origin}/p/${token}`
