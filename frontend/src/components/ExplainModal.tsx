import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface ExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  explanation: string;
  nodes: any[];
  edges: any[];
}

type ExplanationTreeNode = {
  id: string;
  label: string;
  descriptionLines: string[];
  children: ExplanationTreeNode[];
};

type StructuredExplanation = {
  overview: string;
  nodeExplanations: Record<string, string[]>;
};

const cleanText = (value: unknown, fallback = "") =>
  String(value || fallback)
    .replace(/\*\*/g, "")
    .replace(/^#+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

const getNodeLabel = (node: any) => cleanText(node?.data?.label, "Untitled node");

const getNodeDescription = (node: any) =>
  cleanText(node?.data?.description || node?.data?.subtitle || "", "");

const getRootLabel = (nodes: any[], edges: any[]) => {
  const titleNode = nodes.find((node) => node?.data?.isTitle);
  if (titleNode) return getNodeLabel(titleNode);

  const nodeIds = new Set(nodes.map((node) => node.id));
  const targetIds = new Set(edges.map((edge) => edge.target));
  const root = nodes.find((node) => nodeIds.has(node.id) && !targetIds.has(node.id) && !node?.data?.isTitle);
  return root ? getNodeLabel(root) : "Diagram Explanation";
};

const formatFallbackExplanation = (text: string) => {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => cleanText(line.replace(/^\s*[-*]\s*/, "")))
    .filter(Boolean);

  return lines.length > 0
    ? lines.slice(0, 4).join(" ")
    : "This item belongs to the generated diagram structure.";
};

const splitIntoShortLines = (text: string, maxLines: number) => {
  const cleaned = cleanText(text);
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => cleanText(sentence))
    .filter(Boolean);

  if (sentences.length > 1) return sentences.slice(0, maxLines);

  const words = cleaned.split(" ");
  if (words.length <= 18) return [cleaned];

  const lines: string[] = [];
  for (let index = 0; index < words.length && lines.length < maxLines; index += 18) {
    lines.push(words.slice(index, index + 18).join(" "));
  }
  return lines;
};

const uniqueUsefulLines = (lines: string[]) => {
  const seen = new Set<string>();
  return lines
    .map((line) => cleanText(line))
    .filter((line) => {
      if (!line) return false;
      const key = line.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const parseStructuredExplanation = (text: string): StructuredExplanation | null => {
  try {
    const jsonText = text.match(/\{[\s\S]*\}/)?.[0] || text;
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object" || typeof parsed.nodeExplanations !== "object") {
      return null;
    }

    return {
      overview: cleanText(parsed.overview || ""),
      nodeExplanations: Object.fromEntries(
        Object.entries(parsed.nodeExplanations).map(([nodeId, lines]) => [
          nodeId,
          uniqueUsefulLines(
            Array.isArray(lines)
              ? lines.map((line) => String(line || ""))
              : splitIntoShortLines(String(lines || ""), 4)
          ).slice(0, 4),
        ])
      ),
    };
  } catch {
    return null;
  }
};

const makeExplanationLines = (
  node: any,
  structured: StructuredExplanation | null,
  fallback: string,
  childIds: string[],
  nodeById: Map<string, any>,
  parentNode?: any,
  rootLabel = "this diagram"
) => {
  const label = getNodeLabel(node);
  const parentLabel = parentNode ? getNodeLabel(parentNode) : rootLabel;
  const childLabels = childIds
    .map((childId) => nodeById.get(childId))
    .filter(Boolean)
    .map(getNodeLabel);
  const structuredLines = structured?.nodeExplanations?.[node.id]
    ? uniqueUsefulLines(structured.nodeExplanations[node.id])
    : undefined;
  if (structuredLines && structuredLines.length >= 3) {
    return structuredLines.slice(0, 4);
  }

  const directDescription = getNodeDescription(node);
  const lines = structuredLines?.length
    ? [...structuredLines]
    : directDescription
      ? splitIntoShortLines(directDescription, 4)
      : splitIntoShortLines(fallback, 4);

  if (childLabels.length > 0) {
    lines.push(`${label} covers ${childLabels.slice(0, 4).join(", ")}${childLabels.length > 4 ? ", and related details" : ""}.`);
    lines.push(`These details define what must be understood or completed before the flow continues from ${label}.`);
  } else {
    lines.push(`${label} supports ${parentLabel} by capturing the specific detail needed at this point in the diagram.`);
    lines.push(`The useful output from this node is clear, actionable information that can guide the next connected step.`);
  }

  if (lines.length < 3) {
    lines.push(`${label} should stay focused on the facts, checks, or actions shown by this diagram branch.`);
  }

  return uniqueUsefulLines(lines).slice(0, 4);
};

const buildExplanationTree = (nodes: any[], edges: any[], explanation: string): ExplanationTreeNode => {
  const visibleNodes = nodes.filter((node) => !node?.data?.isTitle);
  const nodeById = new Map(visibleNodes.map((node) => [node.id, node]));
  const childrenById = new Map<string, string[]>();
  const parentById = new Map<string, string>();

  edges.forEach((edge) => {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target) || edge.source === edge.target) return;
    if (parentById.has(edge.target)) return;

    parentById.set(edge.target, edge.source);
    const children = childrenById.get(edge.source) || [];
    children.push(edge.target);
    childrenById.set(edge.source, children);
  });

  const structured = parseStructuredExplanation(explanation);
  const fallback = structured?.overview || formatFallbackExplanation(explanation);
  const visited = new Set<string>();

  const toTreeNode = (nodeId: string): ExplanationTreeNode | null => {
    const sourceNode = nodeById.get(nodeId);
    if (!sourceNode || visited.has(nodeId)) return null;
    visited.add(nodeId);
    const parentNode = parentById.has(nodeId) ? nodeById.get(parentById.get(nodeId) || "") : undefined;

    return {
      id: nodeId,
      label: getNodeLabel(sourceNode),
      descriptionLines: makeExplanationLines(
        sourceNode,
        structured,
        fallback,
        childrenById.get(nodeId) || [],
        nodeById,
        parentNode,
        getRootLabel(nodes, edges)
      ),
      children: (childrenById.get(nodeId) || [])
        .map(toTreeNode)
        .filter(Boolean) as ExplanationTreeNode[],
    };
  };

  const roots = visibleNodes.filter((node) => !parentById.has(node.id));
  const rootChildren = roots
    .map((node) => toTreeNode(node.id))
    .filter(Boolean) as ExplanationTreeNode[];

  visibleNodes.forEach((node) => {
    if (visited.has(node.id)) return;
    const child = toTreeNode(node.id);
    if (child) rootChildren.push(child);
  });

  return {
    id: "root",
    label: getRootLabel(nodes, edges),
    descriptionLines: splitIntoShortLines(fallback, 4),
    children: rootChildren,
  };
};

const findPathToNode = (
  item: ExplanationTreeNode,
  targetId: string,
  path: string[] = []
): string[] | null => {
  const nextPath = [...path, item.id];
  if (item.id === targetId) return nextPath;

  for (const child of item.children) {
    const childPath = findPathToNode(child, targetId, nextPath);
    if (childPath) return childPath;
  }

  return null;
};

function ExplanationTreeItem({
  item,
  depth,
  indexPath,
  expanded,
  selectedId,
  contentRefs,
  onToggle,
}: {
  item: ExplanationTreeNode;
  depth: number;
  indexPath: string;
  expanded: Set<string>;
  selectedId: string;
  contentRefs: MutableRefObject<Record<string, HTMLDivElement | null>>;
  onToggle: (id: string) => void;
}) {
  const isExpanded = expanded.has(item.id);
  const isSelected = selectedId === item.id;
  const hasChildren = item.children.length > 0;
  const showExplanation = isExpanded && isSelected;

  return (
    <div className="relative">
      {depth > 0 && (
        <div
          className="absolute bottom-1 top-1 w-px bg-slate-200"
          style={{ left: depth * 22 - 12 }}
        />
      )}
      <button
        type="button"
        onClick={() => onToggle(item.id)}
        className={`group flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all ${
          isSelected
            ? "border-violet-200 bg-violet-50 text-violet-900 shadow-sm"
            : "border-transparent bg-white text-slate-700 hover:border-slate-200 hover:bg-slate-50"
        }`}
        style={{ marginLeft: depth * 22, width: `calc(100% - ${depth * 22}px)` }}
      >
        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-black ${
          isExpanded
            ? "border-violet-200 bg-white text-violet-700"
            : "border-slate-200 bg-slate-50 text-slate-500 group-hover:text-slate-800"
        }`}>
          {isExpanded ? "-" : hasChildren ? "+" : ">"}
        </span>
        <span className="flex h-6 shrink-0 items-center rounded-full bg-slate-100 px-2 text-[11px] font-black text-slate-500">
          {indexPath}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold">{item.label}</span>
          {hasChildren && (
            <span className="mt-0.5 block text-xs font-semibold text-slate-400">
              {item.children.length} subnode{item.children.length === 1 ? "" : "s"}
            </span>
          )}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            ref={(element) => {
              contentRefs.current[item.id] = element;
            }}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            {showExplanation && (
              <div
                className="mb-3 mt-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                style={{ marginLeft: depth * 22 + 42 }}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                  <span className="text-xs font-black uppercase tracking-wide text-slate-400">Explanation</span>
                </div>
                <div className="space-y-2">
                  {item.descriptionLines.map((line, lineIndex) => (
                    <p key={`${item.id}-line-${lineIndex}`} className="text-sm font-medium leading-7 text-slate-600">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
            {item.children.length > 0 && (
              <div className="space-y-2">
                {item.children.map((child, childIndex) => (
                  <ExplanationTreeItem
                    key={child.id}
                    item={child}
                    depth={depth + 1}
                    indexPath={`${indexPath}.${childIndex + 1}`}
                    expanded={expanded}
                    selectedId={selectedId}
                    contentRefs={contentRefs}
                    onToggle={onToggle}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ExplainModal({ isOpen, onClose, explanation, nodes, edges }: ExplainModalProps) {
  const tree = useMemo(() => buildExplanationTree(nodes, edges, explanation), [nodes, edges, explanation]);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["root"]));
  const [selectedId, setSelectedId] = useState("root");
  const contentRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    setExpanded((current) => new Set(current).add("root"));
  }, [isOpen]);

  const handleToggle = (id: string) => {
    setExpanded((current) => {
      if (current.has(id)) {
        const parentPath = findPathToNode(tree, id)?.slice(0, -1) || ["root"];
        setSelectedId(parentPath[parentPath.length - 1] || "root");
        return new Set(parentPath.length > 0 ? parentPath : ["root"]);
      }

      setSelectedId(id);
      const openPath = findPathToNode(tree, id) || ["root", id];
      const next = new Set(openPath);
      if (id !== "root") {
        window.setTimeout(() => {
          contentRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 260);
      }
      return next;
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 20 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-white p-6">
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-slate-800">Architecture Analysis</h2>
                <p className="mt-1 truncate text-sm text-slate-500">{tree.label}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600"
                aria-label="Close explanation panel"
              >
                <X size={20} />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 overflow-y-auto bg-white p-6">
              <div className="mb-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4">
                <div className="text-xs font-black uppercase tracking-wide text-slate-400">Main Topic</div>
                <div className="mt-1 text-lg font-black text-slate-900">{tree.label}</div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <ExplanationTreeItem
                  item={tree}
                  depth={0}
                  indexPath="1"
                  expanded={expanded}
                  selectedId={selectedId}
                  contentRefs={contentRefs}
                  onToggle={handleToggle}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
