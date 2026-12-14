import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ACTIVITY_ELEMENTS, urlTransform } from "@/lib/markdown";
import styles from "./ActivityBody.module.css";

export function ActivityBody({
  markdown,
  tableLabel,
}: {
  markdown: string;
  tableLabel: string;
}) {
  if (!markdown.trim()) return null;
  return (
    <div className={styles.body}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        allowedElements={[...ACTIVITY_ELEMENTS]}
        unwrapDisallowed
        urlTransform={urlTransform}
        components={{
          // The page keeps one H1, so Markdown headings drop a level.
          h1: ({ children }) => <h2>{children}</h2>,
          h2: ({ children }) => <h3>{children}</h3>,
          h3: ({ children }) => <h4>{children}</h4>,
          h4: ({ children }) => <h4>{children}</h4>,
          h5: ({ children }) => <h4>{children}</h4>,
          h6: ({ children }) => <h4>{children}</h4>,
          a: ({ href, children }) =>
            href ? <a href={href}>{children}</a> : <>{children}</>,
          table: ({ children }) => (
            <div
              className={styles.tableRegion}
              role="region"
              tabIndex={0}
              aria-label={tableLabel}
            >
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
