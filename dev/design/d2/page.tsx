import React from 'react';
import { Badge, Banner, PartCard, BottomSheet, Button, Field, Chip, Header, YourCarBar } from '@/components/ui';

const Frame = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className=" w-[390px] border border-line-default p-4 bg-surface-white rounded-card shadow-sm flex-shrink-0\>
 <h3 className=\text-center font-bold text-ink-navy mb-4\>{title}</h3>
 {children}
 </div>
);

export default function DesignD2Page() {
 return (
 <div className=\p-8 flex flex-wrap gap-8 bg-surface-paper min-h-screen\>
 <Frame title=\Search / Suggestions\>
 <div className=\flex flex-col gap-4\>
 <Field placeholder=\Search...\ value=\brek\ />
 </div>
 </Frame>
 <Frame title=\Search / No results\>
 <p className=\text-ink-navy\>No parts found for 'brekk padz'</p>
 </Frame>
 <Frame title=\Search / No results - No Car\>
 <p>No car variant</p>
 </Frame>
 <Frame title=\Search / Request sent\>
 <p className=\text-status-fits\>Request sent</p>
 </Frame>
 <Frame title=\Filters / Sheet\>
 <p>Filters sheet</p>
 </Frame>
 <Frame title=\Category / Top level\>
 <p>Categories</p>
 </Frame>
 <Frame title=\Category / Sub-category list\>
 <p>Sub-category list</p>
 </Frame>
 </div>
 );
}
