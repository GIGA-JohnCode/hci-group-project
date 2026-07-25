import {
  StickyNote,
  Book,
  Presentation,
  FileText,
  Library,
  File,
} from "lucide-react";
import { ResourceCategory } from "../../types";

export function CatIcon({
  category,
  size = 13,
}: {
  category: ResourceCategory;
  size?: number;
  className?: string;
}) {
  if (category === "Notes")
    return <StickyNote size={size} className="shrink-0" />;
  if (category === "Book")
    return <Book size={size} className="shrink-0" />;
  if (category === "Slides")
    return <Presentation size={size} className="shrink-0" />;
  if (category === "Question Paper")
    return <FileText size={size} className="shrink-0" />;
  if (category === "Reference")
    return <Library size={size} className="shrink-0" />;
  return <File size={size} className="shrink-0" />;
}
