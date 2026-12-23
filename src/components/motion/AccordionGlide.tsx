import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";

interface AccordionGlideProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function AccordionGlide({ title, defaultOpen = false, children }: AccordionGlideProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="fold">
      <h3>
        <button type="button" className="fold-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
          <span>{title}</span>
          <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ type: "spring", stiffness: 360, damping: 26 }} aria-hidden="true">
            <Plus size={22} />
          </motion.span>
        </button>
      </h3>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ overflow: "hidden" }}
            >
              <div className="fold-body">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
