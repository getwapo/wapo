import { Button } from '@wapo/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@wapo/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@wapo/ui/popover'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useId, useState } from 'react'

export interface FilterOption {
  keywords?: string
  label: string
  value: string
}

export function FilterCombobox({
  label,
  value,
  options,
  onChange,
  searchPlaceholder = 'Buscar…',
}: {
  label: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
  searchPlaceholder?: string
}) {
  const [open, setOpen] = useState(false)
  const listID = useId()
  const selected = options.find((option) => option.value === value)

  return (
    <Popover
      onOpenChange={setOpen}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button
          aria-controls={listID}
          aria-expanded={open}
          aria-label={label}
          className="h-8 w-full justify-between px-2.5 font-normal text-xs"
          role="combobox"
          variant="outline"
        >
          <span className="truncate">{selected?.label || label}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-52 p-0"
      >
        <Command>
          <CommandInput
            aria-label={`Buscar ${label}`}
            placeholder={searchPlaceholder}
          />
          <CommandList id={listID}>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={`${option.value}:${option.label}`}
                  onSelect={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                  value={`${option.label} ${option.keywords || ''}`}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {option.label}
                  </span>
                  {option.value === value && (
                    <Check className="ml-auto size-4" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
