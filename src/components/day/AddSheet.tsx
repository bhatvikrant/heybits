import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { onAdd, type AddTo } from "@/lib/add";
import { useToday } from "@/store/context";
import { AddForm } from "./AddItem";

/** What the Add button opens, wherever it is. */
export function AddSheet() {
  const today = useToday();
  const [to, setTo] = useState<AddTo | null>(null);
  useEffect(() => onAdd(setTo), []);
  return (
    <Dialog open={!!to} onOpenChange={(o) => !o && setTo(null)}>
      <DialogContent title="Add">{to ? <AddForm to={to} today={today} onClose={() => setTo(null)} /> : null}</DialogContent>
    </Dialog>
  );
}
