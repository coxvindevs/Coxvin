import { BOOKING_URL } from '@/lib/contact';
import { ArrowUpRight, Plus } from 'lucide-react';
import styles from './FaqSection.module.css';
import { faqs } from '@/lib/content';

export default function FaqSection() {
  return <section id="faqs" className={styles.section} aria-labelledby="faq-title">
    <div className={styles.layout}>
      <header className={styles.intro}>
        <span className={styles.eyebrow}>FAQs</span>
        <h2 id="faq-title">Questions,<br />answered.</h2>
        <p>A few practical details about working together. For anything specific, let&apos;s talk.</p>
        <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className={styles.contact}>Start a conversation <ArrowUpRight size={18} aria-hidden="true" /></a>
      </header>
      <div className={styles.list}>{faqs.map(({ question, answer }, index) => {
        return <details className={styles.item} key={question}>
          <summary className={styles.question}>
            <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span>{question}</span><Plus size={20} strokeWidth={1.5} aria-hidden="true" className={styles.icon} />
          </summary>
          <div className={styles.answer}>
            <div className={styles.clip}><p>{answer}</p></div>
          </div>
        </details>;
      })}</div>
    </div>
  </section>;
}
