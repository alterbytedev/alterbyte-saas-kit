import type { Metadata } from "next";
import Image from "next/image";
import { Building2, FileText, KeyRound, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ListGroup,
  ListGroupItem,
  Progress,
  Status,
} from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { ArticleCarousel, DepartmentTree, PhotoCarousel, PlanList, StepOrder } from "./CardDemos";
import office from "./office.svg";

export const metadata: Metadata = { title: "Cards, lists and carousel" };

export default async function CardsPage() {
  await requirePageAccess("/dashboard/samples/cards");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Cards, lists and carousel"
        description="Use a card for one thing that stands on its own. For many of the same thing, a list or table reads faster."
      />
      <Example title="Cards" uses="Card" className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Business plan</CardTitle>
            <CardDescription>Renews on 1 March 2027</CardDescription>
            <CardAction><Badge variant="success">Active</Badge></CardAction>
          </CardHeader>
          <CardContent><Progress label="Seats" value={84} valueText="42 of 50" /></CardContent>
          <CardFooter className="justify-end gap-2">
            <Button variant="outline">Change plan</Button>
          </CardFooter>
        </Card>
        <Card className="pt-0">
          <Image src={office} alt="Office building with lit windows" className="aspect-video w-full rounded-t-lg object-cover" />
          <CardHeader>
            <CardTitle>Jakarta office</CardTitle>
            <CardDescription>Opens on 11 January with room for 60 people.</CardDescription>
          </CardHeader>
          <CardContent>
            <ButtonLink href="/dashboard/samples/record" variant="outline">See the plan</ButtonLink>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Hannah Vogel</CardTitle>
            <CardDescription>Purchasing, Berlin</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            <p>hannah.vogel@example.com</p>
            <p><Status tone="success">Available</Status></p>
          </CardContent>
        </Card>
      </Example>
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="Carousel of pictures" uses="Carousel" description="Swipe, use the arrows, or the arrow keys. It never moves by itself." className="">
          <PhotoCarousel />
        </Example>
        <Example title="Several slides at once" uses="Carousel slideClassName" description="The next one shows a little, so people know there is more." className="">
          <ArticleCarousel />
        </Example>
        <Example title="List of links" uses="ListGroup" className="">
          <ListGroup>
            <ListGroupItem icon={Users} title="Users" description="Who can sign in" end={<span className="text-muted-foreground tabular-nums">48</span>} href="/dashboard/platform/users" />
            <ListGroupItem icon={KeyRound} title="Roles" description="What they can do" end={<span className="text-muted-foreground tabular-nums">4</span>} href="/dashboard/platform/roles" />
            <ListGroupItem icon={Building2} title="Public site" href="/home" />
          </ListGroup>
        </Example>
        <Example title="List with one choice" uses="ListGroupItem current" className="">
          <PlanList />
        </Example>
        <Example title="List with details" uses="ListGroupItem end" className="">
          <ListGroup>
            <ListGroupItem icon={FileText} title="contract-2027.pdf" description="1.2 MB, added today" end={<Status tone="warning">To sign</Status>} />
            <ListGroupItem icon={FileText} title="quote-4471.pdf" description="340 KB, added 15 Dec" end={<Status tone="success">Signed</Status>} />
          </ListGroup>
        </Example>
        <Example title="List to put in order" uses="SortableList" description="Drag by the dots, or select them and use the arrow keys." className="">
          <StepOrder />
        </Example>
        <Example title="Things inside things" uses="Tree" description="Folders, departments, categories. The arrow keys open and close." className="">
          <DepartmentTree />
        </Example>
        <Example title="People" uses="Avatar, AvatarGroup" className="flex flex-wrap items-center gap-4">
          <Avatar size="sm"><AvatarFallback>HV</AvatarFallback></Avatar>
          <Avatar><AvatarFallback>DA</AvatarFallback></Avatar>
          <Avatar size="lg"><AvatarFallback>KM</AvatarFallback><AvatarBadge className="bg-success" role="img" aria-label="Online" /></Avatar>
          <AvatarGroup>
            {["HV", "DA", "KM"].map((initials) => (
              <Avatar key={initials}><AvatarFallback>{initials}</AvatarFallback></Avatar>
            ))}
            <AvatarGroupCount>+5</AvatarGroupCount>
          </AvatarGroup>
        </Example>
      </div>
    </div>
  );
}
