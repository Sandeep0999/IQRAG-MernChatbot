import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  FileSearch,
  FileText,
  Lock,
  MessageSquareText,
  Quote,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useAuth } from '../contexts/AuthContext';

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'Chat with your documents',
    description:
      'Ask natural-language questions against any uploaded PDF and receive clear, structured answers in seconds.',
  },
  {
    icon: Sparkles,
    title: 'Context-aware AI responses',
    description:
      'Answers are grounded strictly in retrieved passages from your document—reducing unsupported guesses.',
  },
  {
    icon: Quote,
    title: 'Source-backed excerpts',
    description:
      'Every assistant reply includes the exact chunk references and text excerpts retrieved for transparency.',
  },
  {
    icon: Lock,
    title: 'Private & scoped access',
    description:
      'JWT authentication and user-scoped storage keep your documents, chunks, and chat history isolated to your account.',
  },
  {
    icon: FileText,
    title: 'Large PDF ingestion',
    description:
      'Upload text-based PDFs up to 100 MB with automatic cleaning, smart boundary chunking, and overlapping context.',
  },
  {
    icon: FileSearch,
    title: 'Semantic vector search',
    description:
      'Gemini embeddings and cosine similarity retrieval locate relevant sections even when phrasing differs.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: UploadCloud,
    title: 'Upload your PDF',
    description:
      'Drag and drop lecture notes, research papers, or manuals up to 100 MB into your private knowledge base.',
  },
  {
    step: '02',
    icon: BookOpen,
    title: 'Automatic indexing',
    description:
      '!QRAG extracts clean text, creates overlapping chunks, and builds Gemini vector embeddings stored in MongoDB.',
  },
  {
    step: '03',
    icon: MessageSquareText,
    title: 'Ask & verify',
    description:
      'Ask questions in a focused chat interface and inspect the retrieved source chunks alongside every response.',
  },
];

function RevealSection({ children, className = '', delay = 0 }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [isScrolled, setIsScrolled] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (!element) return;
    element.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      {/* Sticky Navigation Bar */}
      <header
        className={`sticky top-0 z-[var(--z-sticky)] transition-all duration-normal ${
          isScrolled
            ? 'bg-bg/90 backdrop-blur-md border-b border-border'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="focus-visible:outline-none rounded-md">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[14px] text-text-secondary">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-text transition-colors duration-fast"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-text transition-colors duration-fast"
            >
              How it works
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeSwitcher variant="compact" />

            {isAuthenticated ? (
              <Link to="/chat">
                <Button size="sm">
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">
                    Get started
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto text-center">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-bg-secondary text-[12.5px] font-medium text-text-secondary mb-6"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>!QRAG — Upload. Ask. Understand.</span>
            </motion.div>

            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="text-[40px] sm:text-[52px] lg:text-[62px] font-semibold tracking-[-0.03em] leading-[1.08] text-text max-w-3xl mx-auto"
            >
              Your knowledge.
              <br />
              One conversation away.
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="mt-6 text-[16px] sm:text-[18px] text-text-secondary max-w-2xl mx-auto leading-relaxed"
            >
              Connect your PDF documents, ask questions in plain language, and get accurate
              answers grounded in your own knowledge with verifiable source excerpts.
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3"
            >
              <Link to={isAuthenticated ? '/chat' : '/signup'}>
                <Button size="lg">
                  {isAuthenticated ? 'Go to Chat' : 'Get Started'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => scrollToSection('features')}
              >
                Explore Features
              </Button>
            </motion.div>
          </div>

          {/* Subtle Product Preview */}
          <RevealSection delay={0.12} className="max-w-4xl mx-auto mt-14 sm:mt-16">
            <div className="rounded-xl border border-border bg-bg-elevated shadow-floating overflow-hidden">
              {/* Mock Window Bar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-bg-sidebar">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="ml-2 text-[12px] font-medium text-text-secondary">
                    Operating_Systems_Unit_3.pdf
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-success-bg)] text-[var(--color-success)] border border-[var(--color-success-border)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  Indexed
                </span>
              </div>

              {/* Preview Conversation */}
              <div className="p-5 sm:p-8 space-y-6 bg-bg">
                <div className="flex justify-end">
                  <div className="max-w-md rounded-2xl rounded-br-sm bg-bg-secondary border border-border px-4 py-2.5 text-[14.5px] text-text">
                    What are the four Coffman conditions required for a deadlock to occur?
                  </div>
                </div>

                <div className="space-y-3 max-w-2xl">
                  <div className="text-[12px] font-medium text-text-secondary flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    <span>!QRAG Assistant</span>
                  </div>
                  <div className="text-[14.5px] text-text leading-relaxed space-y-2">
                    <p>
                      Based on your uploaded notes, a deadlock can arise only if these four
                      conditions hold simultaneously:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-text-secondary">
                      <li>
                        <strong className="text-text font-medium">Mutual Exclusion:</strong> At
                        least one resource must be held in a non-shareable mode.
                      </li>
                      <li>
                        <strong className="text-text font-medium">Hold and Wait:</strong> A
                        process holds at least one resource while waiting for additional ones.
                      </li>
                      <li>
                        <strong className="text-text font-medium">No Preemption:</strong>{' '}
                        Resources cannot be forcibly taken away until voluntarily released.
                      </li>
                      <li>
                        <strong className="text-text font-medium">Circular Wait:</strong> A
                        closed chain of processes exists, each waiting for a resource held by
                        the next.
                      </li>
                    </ul>
                  </div>

                  {/* Source Pills */}
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-medium text-text-muted">
                      Retrieved context:
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-bg-secondary text-[12px] text-text-secondary">
                      <Quote className="h-3 w-3 text-accent" />
                      Chunk #4
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-bg-secondary text-[12px] text-text-secondary">
                      <Quote className="h-3 w-3 text-accent" />
                      Chunk #5
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </RevealSection>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="scroll-mt-20 py-20 px-4 sm:px-6 border-t border-border bg-bg-secondary/50"
        >
          <div className="max-w-6xl mx-auto">
            <RevealSection className="max-w-2xl">
              <p className="text-[12.5px] font-semibold uppercase tracking-wider text-accent">
                Capabilities
              </p>
              <h2 className="mt-2 text-[28px] sm:text-[34px] font-semibold tracking-tight text-text">
                Built for focused document understanding
              </h2>
              <p className="mt-3 text-[15.5px] text-text-secondary leading-relaxed">
                Every piece of !QRAG—from text extraction and chunk overlap to cosine
                similarity retrieval—is engineered for reliable, inspectable answers.
              </p>
            </RevealSection>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <RevealSection key={feature.title} delay={index * 0.04}>
                    <div className="h-full p-6 rounded-lg border border-border bg-bg hover:border-border-strong transition-colors duration-fast">
                      <div className="h-9 w-9 rounded-md bg-accent-subtle text-accent flex items-center justify-center mb-4">
                        <Icon className="h-[18px] w-[18px]" />
                      </div>
                      <h3 className="text-[16px] font-semibold text-text">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-[14px] text-text-secondary leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </RevealSection>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="scroll-mt-20 py-20 px-4 sm:px-6 border-t border-border">
          <div className="max-w-6xl mx-auto">
            <RevealSection className="max-w-2xl">
              <p className="text-[12.5px] font-semibold uppercase tracking-wider text-accent">
                How it works
              </p>
              <h2 className="mt-2 text-[28px] sm:text-[34px] font-semibold tracking-tight text-text">
                From static PDF to interactive answers in three steps
              </h2>
            </RevealSection>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {STEPS.map((item, index) => {
                const Icon = item.icon;
                return (
                  <RevealSection key={item.step} delay={index * 0.06}>
                    <div className="h-full p-6 rounded-lg border border-border bg-bg-secondary/40">
                      <div className="flex items-center justify-between mb-5">
                        <span className="text-[12px] font-mono font-medium text-accent px-2 py-0.5 rounded bg-accent-subtle">
                          Step {item.step}
                        </span>
                        <Icon className="h-5 w-5 text-text-secondary" />
                      </div>
                      <h3 className="text-[17px] font-semibold text-text">{item.title}</h3>
                      <p className="mt-2 text-[14px] text-text-secondary leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </RevealSection>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 px-4 sm:px-6 border-t border-border bg-bg-secondary/50">
          <RevealSection className="max-w-3xl mx-auto text-center">
            <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-tight text-text">
              Ready to query your documents?
            </h2>
            <p className="mt-3 text-[15.5px] text-text-secondary max-w-xl mx-auto">
              Create your account, upload your first PDF, and start getting clear,
              source-cited answers in moments.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/chat' : '/signup'}>
                <Button size="lg">
                  {isAuthenticated ? 'Open !QRAG Workspace' : 'Create Free Account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign in
                  </Button>
                </Link>
              )}
            </div>
          </RevealSection>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-bg py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <BrandLogo size="sm" showTagline />

          <div className="flex flex-wrap items-center gap-6 text-[13px] text-text-secondary">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-text transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-text transition-colors"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="hover:text-text transition-colors"
            >
              Data & AI Notice
            </button>
            <Link to="/login" className="hover:text-text transition-colors">
              Login
            </Link>
            <Link to="/signup" className="hover:text-text transition-colors">
              Sign up
            </Link>
          </div>
        </div>
      </footer>

      <Modal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Data & External AI Processing Notice"
        description="How !QRAG handles your uploaded PDF documents and questions."
      >
        <div className="space-y-3 text-[13.5px] text-text-secondary leading-relaxed">
          <p>
            Every uploaded document, extracted chunk, embedding vector, and chat message in
            !QRAG is scoped strictly to your authenticated user account in MongoDB.
          </p>
          <p>
            To generate embeddings and grounded answers, extracted text chunks and your
            questions are transmitted to the configured external Gemini Embedding API and
            Groq LLM API. Avoid uploading sensitive or strictly confidential files.
          </p>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => setPrivacyOpen(false)}>Got it</Button>
        </div>
      </Modal>
    </div>
  );
}
