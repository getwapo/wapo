import {
  Children,
  type ComponentProps,
  Fragment,
  isValidElement,
  type ReactNode,
  useCallback,
  useMemo,
  useState,
} from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select'

interface Option {
  disabled: boolean
  label: ReactNode
  value: string
}

function optionsFromChildren(children: ReactNode): Option[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string | number
        children?: ReactNode
        disabled?: boolean
      }>(child)
    ) {
      return []
    }

    if (child.type === Fragment) {
      return optionsFromChildren(child.props.children)
    }

    if (child.type !== 'option') {
      return []
    }

    return [
      {
        value: String(child.props.value ?? ''),
        label: child.props.children,
        disabled: child.props.disabled ?? false,
      },
    ]
  })
}

// Options are data descriptors only; no native select/option elements are rendered.
export function SelectField({
  children,
  value,
  onValueChange,
  required,
  name,
  disabled,
  ...props
}: Omit<
  ComponentProps<typeof SelectTrigger>,
  'children' | 'value' | 'onChange'
> & {
  children: ReactNode
  value: string
  onValueChange: (value: string) => void
  required?: boolean
  name?: string
}) {
  const options = useMemo(() => optionsFromChildren(children), [children])
  const [container, setContainer] = useState<HTMLElement | null>(null)
  const triggerRef = useCallback(
    (node: HTMLButtonElement | null) =>
      setContainer(
        node?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ??
          null,
      ),
    [],
  )

  return (
    <Select
      disabled={disabled}
      items={options}
      name={name}
      onValueChange={(next) => onValueChange(next ?? '')}
      required={required}
      value={value}
    >
      <SelectTrigger
        {...props}
        ref={triggerRef}
      >
        <SelectValue className="min-w-0 flex-1 truncate" />
      </SelectTrigger>
      <SelectContent container={container}>
        {options.map((option) => (
          <SelectItem
            disabled={option.disabled}
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
