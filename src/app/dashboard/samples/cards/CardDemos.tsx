"use client";

import { useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Carousel, ListGroup, ListGroupItem, SortableList } from "@/components/ui";
import office from "./office.svg";
import port from "./port.svg";
import warehouse from "./warehouse.svg";

const photos = [
  { src: warehouse, alt: "Warehouse shelves filled with boxes", caption: "Warehouse in Osaka, after the move" },
  { src: port, alt: "Cargo ship loaded with containers", caption: "First shipment leaving Jakarta" },
  { src: office, alt: "Three office buildings", caption: "The new office in Berlin" },
];

export function PhotoCarousel() {
  return (
    <Carousel label="Photos of our sites">
      {photos.map((photo) => (
        <figure key={photo.caption}>
          <Image src={photo.src} alt={photo.alt} className="aspect-video w-full rounded-lg object-cover" />
          <figcaption className="mt-2 text-muted-foreground">{photo.caption}</figcaption>
        </figure>
      ))}
    </Carousel>
  );
}

const articles = [
  ["Close the month faster", "Match payments to invoices in one step."],
  ["Invite a supplier", "They add their own bank details."],
  ["Set spending limits", "Requests above the limit go to finance."],
  ["Work with exports", "Open any table in a spreadsheet."],
  ["Plan a stock count", "Split the work by aisle."],
];

export function ArticleCarousel() {
  return (
    <Carousel label="Help articles" slideClassName="basis-[70%] sm:basis-[45%]">
      {articles.map(([title, text]) => (
        <Card key={title} className="h-full">
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
          <CardContent className="mt-auto text-muted-foreground">3 minutes</CardContent>
        </Card>
      ))}
    </Carousel>
  );
}

const plans = [
  ["Starter", "Up to 10 people"],
  ["Business", "Up to 50 people"],
  ["Enterprise", "No limit, with priority support"],
];

export function PlanList() {
  const [plan, setPlan] = useState("Business");
  return (
    <ListGroup>
      {plans.map(([name, text]) => (
        <ListGroupItem
          key={name}
          title={name}
          description={text}
          current={name === plan}
          end={name === plan && <Check className="size-4 text-primary" aria-hidden="true" />}
          onClick={() => setPlan(name)}
        />
      ))}
    </ListGroup>
  );
}

export function StepOrder() {
  const [steps, setSteps] = useState(["Unload", "Count", "Check for damage", "Put on the shelf", "Update the stock"]);
  return (
    <SortableList label="Steps when goods arrive" items={steps} getId={(step) => step} getName={(step) => step} onReorder={setSteps}>
      {(step) => step}
    </SortableList>
  );
}
