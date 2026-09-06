// Adapted from shadcn/ui base-nova. See README.md and LICENSE in this directory.
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from '@/lib/utils';

function Tabs({ className, orientation = 'horizontal', ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      orientation={orientation}
      className={cn('flex gap-3 data-[orientation=horizontal]:flex-col', className)}
      {...props}
    />
  );
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'inline-flex w-fit gap-1 rounded-lg bg-panel-raised p-1 data-[orientation=vertical]:flex-col',
        className
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'rounded-md border border-transparent px-3 py-2 text-sm text-muted outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary-highlight data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[active]:border-selected-border data-[active]:bg-selected data-[active]:text-foreground',
        className
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        'flex-1 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary-highlight',
        className
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
