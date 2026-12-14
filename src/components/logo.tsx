import Image from 'next/image'

// Green logo in light mode, white logo in dark mode.
export default function Logo({ className = 'h-9' }: { className?: string }) {
  return (
    <>
      <Image src="/logo-transparent.png" alt="Matcha Home" width={802} height={232} className={`${className} w-auto dark:hidden`} priority />
      <Image src="/logo-white.png" alt="Matcha Home" width={802} height={230} className={`${className} w-auto hidden dark:block`} priority />
    </>
  )
}
