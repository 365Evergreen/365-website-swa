import type { PostContent } from "../../types/content";

export interface PostSettings {
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: string | null;
  status: string;
}

export interface SettingsDrawerProps {
  id: string;
  open: boolean;
  post: PostContent;
  disabled?: boolean;
  docked?: boolean;
  onChange: (changes: Partial<PostSettings>) => void;
  onUpload: (file: File) => Promise<string>;
  onClose: () => void;
}
