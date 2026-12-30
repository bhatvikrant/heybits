import { Navigate, useParams } from "react-router";
import { isDate } from "@shared/dates";
import { DayView } from "@/components/day/DayView";
import { useToday } from "@/store/context";

export default function DayPage() {
  const { date } = useParams();
  const today = useToday();
  if (!isDate(date) || date >= today) return <Navigate to="/" replace />;
  return <DayView key={date} date={date} today={today} />;
}
