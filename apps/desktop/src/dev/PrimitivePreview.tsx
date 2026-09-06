import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// ENV-02-T04 acceptance fixture; excluded from production by main.tsx.
export default function PrimitivePreview() {
  const [count, setCount] = useState(0);
  return (
    <TooltipProvider>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
        <h1 className="text-2xl">UI primitive preview</h1>
        <section aria-label="Buttons" className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setCount((value) => value + 1)}>Count click</Button>
          <Button disabled onClick={() => setCount((value) => value + 1)}>
            Disabled
          </Button>
          <output aria-live="polite">Clicks: {count}</output>
        </section>
        <Tabs defaultValue="overview">
          <TabsList aria-label="Preview sections">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="unavailable" disabled>
              Unavailable
            </TabsTrigger>
          </TabsList>
          <TabsContent value="overview">Overview panel content</TabsContent>
          <TabsContent value="details">Details panel content</TabsContent>
          <TabsContent value="unavailable">Unavailable panel content</TabsContent>
        </Tabs>
        <Tabs defaultValue="first" orientation="vertical">
          <TabsList aria-label="Vertical preview sections">
            <TabsTrigger value="first">First</TabsTrigger>
            <TabsTrigger value="second">Second</TabsTrigger>
          </TabsList>
          <TabsContent value="first">First vertical panel</TabsContent>
          <TabsContent value="second">Second vertical panel</TabsContent>
        </Tabs>
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Example dialog</DialogTitle>
                <DialogDescription>
                  Use Tab to move within this dialog and Escape or Close to dismiss it.
                </DialogDescription>
              </DialogHeader>
              <Button variant="secondary">Example action</Button>
            </DialogContent>
          </Dialog>
          <Tooltip>
            <TooltipTrigger render={<Button variant="outline" />}>Tooltip example</TooltipTrigger>
            <TooltipContent>Additional context on hover or keyboard focus.</TooltipContent>
          </Tooltip>
        </div>
      </main>
    </TooltipProvider>
  );
}
