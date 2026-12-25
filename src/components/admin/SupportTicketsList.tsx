"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";

export default function SupportTicketsList() {
  const { token } = useAuth();
  const tickets = useQuery(api.support.getTickets, token ? { token } : "skip");

  if (!tickets) {
    return <div className="text-muted-foreground">Loading tickets...</div>;
  }

  if (tickets.length === 0) {
    return (
      <div className="py-10 text-center text-muted-foreground text-sm">
        No support tickets found.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-mono font-semibold text-muted-foreground pb-2 border-b-2 border-border">Support Tickets</h2>

      <ul className="divide-y divide-dashed divide-border border-b-2 border-border">
        {tickets.map((ticket: any) => (
          <li key={ticket._id} className="py-5 grid md:grid-cols-4 gap-4">
            <div className="md:col-span-1 space-y-2 min-w-0">
              <h4 className="font-semibold text-sm break-words">{ticket.subject}</h4>
              <p className="text-xs font-mono text-muted-foreground">ID: {ticket._id.slice(-8).toUpperCase()}</p>
              <p className="text-xs font-mono flex gap-3">
                <span className={ticket.status === 'open' ? 'text-primary font-semibold' : 'text-muted-foreground'}>{ticket.status}</span>
                <span className={ticket.priority === 'high' ? 'text-destructive font-semibold' : 'text-muted-foreground'}>{ticket.priority}</span>
              </p>
              <div className="text-sm pt-1">
                <p className="text-xs font-mono text-muted-foreground">From</p>
                <p className="font-medium">{ticket.name}</p>
                <p className="text-xs font-mono text-muted-foreground mt-2">Email</p>
                <p className="text-primary break-all">{ticket.email}</p>
                <p className="text-xs font-mono text-muted-foreground mt-2">Date</p>
                <p className="font-mono text-xs">{format(ticket.createdAt, 'MMM d, yyyy')}</p>
              </div>
            </div>
            <div className="md:col-span-3">
              <p className="text-xs font-mono text-muted-foreground mb-2">Message</p>
              <div className="p-4 border border-border bg-card text-sm leading-relaxed whitespace-pre-wrap">{ticket.message}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
