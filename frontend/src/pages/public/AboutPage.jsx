import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, HeartHandshake, Sparkles, Compass, Waves, CircleDot, Trophy } from 'lucide-react';

export default function AboutPage() {
  return (
    <div>
      <section className="bg-resort-beige/70 border-b border-resort-sand py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2 items-center">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-resort-softgreen">
              Our Story
            </p>
            <h1 className="text-5xl font-semibold text-resort-darkgreen leading-tight">
              Carefree Days & Warm Bacolod Hospitality at Budget-Friendly Rates
            </h1>
            <p className="text-base text-resort-muted leading-relaxed">
              Located at Prk. Sawmill 3, Brgy. Bata, Bacolod City, Negros Occidental,{' '}
              <strong>Carefree Cove Resort</strong> was built for everyday Filipinos, families,
              couples, solo travelers, and barkada groups who want a clean, refreshing resort
              experience without luxury resort prices.
            </p>
            <p className="text-base text-resort-muted leading-relaxed">
              Whether you are booking a cozy Single or Couple Room, an open-air Nipa Cottage by the
              pool, a Family Room, a VIP Suite, or our Grand Function Hall for 15+ guests, our team
              makes sure your stay feels effortless and memorable.
            </p>
            <Link to="/accommodations" className="btn-primary">
              Explore Rooms & Cottages
            </Link>
          </div>
          <div className="overflow-hidden rounded-3xl shadow-soft">
            <img
              src="https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80"
              alt="Carefree Cove Resort Grounds"
              className="h-[420px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="card-resort p-8 space-y-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-resort-beige text-resort-darkgreen">
              <Compass className="h-5 w-5" />
            </span>
            <h2 className="text-3xl font-semibold text-resort-darkgreen">Our Mission</h2>
            <p className="text-sm text-resort-muted leading-relaxed">
              To offer a welcoming, safe, and affordable resort space in Bacolod City where families,
              friends, and organizations can celebrate milestones and recharge together.
            </p>
          </div>

          <div className="card-resort p-8 space-y-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-resort-beige text-resort-darkgreen">
              <Sparkles className="h-5 w-5" />
            </span>
            <h2 className="text-3xl font-semibold text-resort-darkgreen">Our Vision</h2>
            <p className="text-sm text-resort-muted leading-relaxed">
              To be Negros Occidental’s favorite community resort—known for honest pricing, clean
              facilities, convenient GCash/PayMaya/Cash booking, and heartfelt service.
            </p>
          </div>
        </div>

        <div className="mt-16">
          <h2 className="text-3xl font-semibold text-resort-darkgreen text-center mb-10">
            Resort Facilities & Highlights
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Waves, title: 'Clean Swimming Pool', text: 'Refreshing pool accessible to room, cottage, and event guests.' },
              { icon: CircleDot, title: 'Billiard Station (For Everyone)', text: 'Open-access billiard lounge where any guest can play and unwind.' },
              { icon: Trophy, title: 'White Sand Volleyball Court', text: 'Soft white-sand court built for fun barkada matches and daytime tournaments.' },
              { icon: Leaf, title: 'Nipa Cottages & Grilling', text: 'Breezy cottages ideal for daytime family picnics and reunions.' },
              { icon: ShieldCheck, title: 'Safe & Family-Friendly', text: 'Well-maintained grounds with attentive front-desk staff.' },
              { icon: HeartHandshake, title: 'Easy GCash, PayMaya & Cash', text: 'Simple 30% reservation fee with fast verification.' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-resort p-6 space-y-2.5 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-resort-cream text-resort-softgreen border border-resort-sand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-resort-darkgreen">{f.title}</h3>
                  <p className="text-xs text-resort-muted leading-relaxed">{f.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
