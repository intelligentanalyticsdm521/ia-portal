/**
 * arion/sites/NewsletterPostBox.tsx — "This post is Issue #8 of your
 * newsletter" (approved mockup MOCKUP_NEWSLETTER_FROM_POST_2026-11-17, step
 * 1): on a post on the Newsletters page, in Set up the post and the post's
 * Details. The words are newsletterPost.newsletterBox (question 3 (b) for the
 * website line until server-side publishing is built).
 */
import { useNavigate } from 'react-router-dom';
import { newsletterBox, type ForPost } from './newsletterPost';

const btn: React.CSSProperties = { fontSize: 13, padding: '6px 12px', borderRadius: 7, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', minHeight: 36, color: 'var(--text-primary, #0B1C24)' };

export function NewsletterPostBox({ box, error, onSendTest, testing, testNote, landing }: {
  box: ForPost | null;
  /** The page the post is on: named in the words. */
  landing?: { name: string; slug: string } | null;
  error?: string | null;
  /** Null until the post (so the issue) exists. */
  onSendTest: (() => void) | null;
  testing?: boolean;
  testNote?: string | null;
}) {
  const navigate = useNavigate();
  const words = box ? newsletterBox(box, landing) : null;
  return (
    <div data-testid="posts-newsletter-box" data-tour="posts-newsletter-box" style={{ border: '1px solid #E64A28', background: 'var(--spark-soft, #FFF4F0)', borderRadius: 9, padding: '12px 14px', display: 'grid', gap: 6, fontSize: 14 }}>
      {!box && !error && <span>Reading your newsletter…</span>}
      {error && <span role="alert">This post is part of your newsletter, but Newsletter Studio did not answer: {error}</span>}
      {words && (
        <>
          <strong data-testid="posts-newsletter-heading">{words.heading}</strong>
          <span>{words.lead}</span>
          <ul style={{ margin: '2px 0 0 18px', padding: 0 }}>
            {words.lines.map((l) => <li key={l}>{l}</li>)}
          </ul>
          {words.note && <span style={{ fontSize: 13, color: '#8A5A00' }} data-testid="posts-newsletter-note">{words.note}</span>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <button type="button" style={btn} data-testid="posts-newsletter-open" onClick={() => navigate(`/app/services/spark_newsletter${box?.issue ? `?issue=${box.issue.id}` : ''}`)}>Open in Newsletter Studio</button>
            <button type="button" style={btn} data-testid="posts-newsletter-test" disabled={!onSendTest || !!testing} title={onSendTest ? 'The email, to your own inbox, exactly as a subscriber gets it' : 'Save the post first: then its issue exists and you can send yourself a test'} onClick={() => onSendTest?.()}>{testing ? 'Sending…' : 'Send me a test'}</button>
          </div>
          {testNote && <span role="status" style={{ fontSize: 13 }}>{testNote}</span>}
        </>
      )}
    </div>
  );
}
