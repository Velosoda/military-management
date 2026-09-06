// Adapted from shadcn/ui base-nova. See README.md and LICENSE in this directory.
import * as React from 'react';
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-lg border text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-highlight focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-on-primary hover:bg-primary/80',
        outline: 'border-border bg-panel text-foreground hover:bg-panel-raised',
        secondary: 'border-transparent bg-panel-raised text-foreground hover:bg-selected',
        ghost: 'border-transparent text-foreground hover:bg-panel-raised',
        destructive: 'border-danger/40 bg-danger/10 text-danger hover:bg-danger/20',
        link: 'border-transparent text-primary-highlight underline-offset-4 hover:underline'
      },
      size: {
        default: 'h-9 gap-2 px-3',
        sm: 'h-8 gap-1.5 px-2.5',
        lg: 'h-10 gap-2 px-4',
        icon: 'size-9'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

// React 18 needs forwardRef when Base UI composes this through its render prop.
const Button = React.forwardRef<
  HTMLButtonElement,
  ButtonPrimitive.Props & VariantProps<typeof buttonVariants>
>(function Button({ className, variant, size, ...props }, ref) {
  return (
    <ButtonPrimitive
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export { Button, buttonVariants };
