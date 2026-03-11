import Image from "next/image";
import { CheckCircle2 } from "lucide-react";

const benefits = [
  "Viverra accumsan in nisl nisi scelerisque",
  "Eget nunc scelerisque viverra mauris",
  "Magna fringilla urna porttitor rhoncus",
];

export function Benefits() {
  return (
    <section id="benefits" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted order-2 lg:order-1">
            <Image
              src="https://picsum.photos/801/601"
              alt="Team collaboration"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
          <div className="space-y-6 order-1 lg:order-2">
            <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Pellentesque habitant morbi tristique senectus
            </h2>
            <p className="text-muted-foreground">
              Nulla facilisi nullam vehicula ipsum a arcu cursus. Vitae ultricies
              leo integer malesuada nunc vel risus commodo viverra. Egestas
              egestas fringilla phasellus faucibus scelerisque.
            </p>
            <ul className="space-y-3">
              {benefits.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-muted-foreground"
                >
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
