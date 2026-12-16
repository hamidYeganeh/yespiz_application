import Image from "next/image";
import { AnimatedTitle } from "@/components/ui/animated-title";
import { BackLink } from "../../components/back-link";
import { BrandLogo } from "../../components/brand-logo";
import { BackIcon } from "@/shared/icons/back-icon";
import { TicketPercent } from "lucide-react";
import type { Ticket } from "./tickets";

export function TicketHeader({href, back, title, parents}: {href:string; back:string; title:string;parents?:readonly string[]}) {
  return <header className="ticket-header"><BackLink href={href} parents={parents} aria-label={back}><BackIcon /></BackLink><AnimatedTitle>{title}</AnimatedTitle></header>;
}
export function TicketIdentity({ticket}: {ticket:Ticket}) {
  return <div className="ticket-identity">
    {ticket.image ? <Image alt="" src={ticket.image} width={44} height={44} /> : <BrandLogo className="ticket-logo" alt="" />}
    <div><strong>{ticket.title}</strong><small>{ticket.kind}</small></div>
  </div>;
}
export function TicketFacts({ticket}: {ticket:Ticket}) {
  return <div className="ticket-facts"><dl>{ticket.facts.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><TicketPercent aria-hidden="true" size={20}/></div>;
}
