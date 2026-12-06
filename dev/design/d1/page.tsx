import React from 'react';
import { Banner, PartCard } from '@/components/ui';

const Frame = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className=" w-[390px] border border-line-default p-4 bg-surface-white rounded-card shadow-sm flex-shrink-0\>
 <h3 className=\text-center font-bold text-ink-navy mb-4\>{title}</h3>
 {children}
 </div>
);

export default function DesignD1Page() {
 return (
 <div className=\p-8 flex gap-4 overflow-x-auto bg-surface-paper min-h-screen\>
 <Frame title=\Product / Fits\>
 <Banner status=\fits\ title=\Fits your Toyota Corolla 2018 . 1.6L\ />
 </Frame>
 <Frame title=\Product / Does not fit\>
 <Banner status=\nofit\ title=\Does not fit your Toyota Corolla 2018\ description=\This part is made for the front axle of other models.\ />
 </Frame>
 <Frame title=\Product / Confirm fit\>
 <Banner status=\confirm\ title=\Confirm fit on WhatsApp\ description=\We have not verified this part for your car yet.\ />
 </Frame>
 <Frame title=\Product / Select your car\>
 <Banner status=\select_car\ title=\Select your car to check fit\ />
 </Frame>
 <Frame title=\Sheet / Select your car\>
 <div className=\p-4\>Sheet / Select your car content</div>
 </Frame>
 <Frame title=\Sheet / Change car\>
 <div className=\p-4\>Sheet / Change car content</div>
 </Frame>
 <Frame title=\Parts list / Card states\>
 <div className=\flex flex-col gap-2\>
 <PartCard status=\fits\ title=\Front Brake Pad Set\ price={6800} />
 <PartCard status=\confirm\ title=\Front Brake Pad Set\ price={6800} />
 <PartCard status=\nofit\ title=\Front Brake Pad Set\ price={6800} />
 <PartCard status=\select_car\ title=\Front Brake Pad Set\ price={6800} />
 </div>
 </Frame>
 </div>
 );
}
