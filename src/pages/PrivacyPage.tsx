import { Link } from 'react-router-dom'

// TEMPLATE: replace the bracketed parts and have it reviewed before launch.
export default function PrivacyPage() {
  return (
    <main className="page narrow prose">
      <p className="crumb"><Link to="/">Back</Link></p>
      <h1>Privacy notice</h1>
      <p>Recap is run by [your name or company, address] ([contact email]). This notice explains what we store and why.</p>

      <h2>What we store</h2>
      <p>For tutors and coaches: your email address, your name (shown to parents), and the students and progress cards you write, including any level, goal, notes and private notes about a student. Students should be entered by first name or nickname only.</p>
      <p>If you choose to add a parent’s phone number (and name), we store it only so your own phone can open a chat with that parent. It is never shown on cards or links, never visible to anyone but you, and we never use it to contact parents.</p>
      <p>For parents: nothing, unless the tutor saves your phone number as described above. Parents open a link and we don’t ask them for any details or set tracking cookies.</p>

      <h2>Who can see it</h2>
      <p>Only you can see your account data. Anyone with a card or progress link you share can see that card or page, which shows the student’s first name, subject, your name and the card text. You can turn a link off or replace it at any time, and the old link stops working immediately.</p>

      <h2>Why we use it</h2>
      <p>To provide the service you signed up for. We don’t sell data, show ads, or use it for profiling.</p>

      <h2>Where it’s stored</h2>
      <p>Data is stored with our infrastructure providers, Supabase (database and sign-in) and Vercel (hosting) [confirm regions and add their data processing terms].</p>

      <h2>Your rights</h2>
      <p>In Settings you can download all your data and permanently delete your account. Deleting your account removes all your students and cards. You can also contact us at [contact email], and you have the right to complain to your data protection authority.</p>

      <h2>Your responsibilities as a tutor or coach</h2>
      <p>Children’s details are personal data. Only record what you need, tell parents you use Recap, get their agreement before saving their phone number, and share links only with the child’s parent or guardian.</p>
    </main>
  )
}
