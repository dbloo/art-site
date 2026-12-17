import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useForm } from '@tanstack/react-form'
import { useState, useEffect } from 'react'
import { z } from 'zod'
import { submitEmail, submitNotificationAlerts } from '@/serverFunctions/email'
import { Spinner } from './spinner'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { useRouterState } from '@tanstack/react-router'
import {Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectValue, SelectTrigger} from './select'
import { X } from 'lucide-react'
import { Checkbox } from './checkbox'



const emailSchema = z.object({
  email: z.email('Please enter a valid email address'),
})



type Status = 'idle' | 'success' | 'duplicate' | 'error'

export const EmailCapture = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<Status>('idle')

  const hash = useRouterState({ select: (s) => s.location.hash })
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    if (hash !== 'newsletter') return

    const input = document.getElementById(
      'newsletter-email',
    ) as HTMLInputElement | null

    input?.focus({ preventScroll: true })

    setFlash(true)
    const timer = setTimeout(() => setFlash(false), 1800)
    return () => clearTimeout(timer)
  }, [hash])

  const emailForm = useForm({
    validators: { onSubmit: emailSchema },
    defaultValues: {
      email: '',
    },

    onSubmit: async ({ value }) => {
      setIsLoading(true)
      setStatus('idle')

      try {
        const result = await submitEmail({ data: value as any })

        if (result.success) {
          emailForm.reset()
          setStatus('success')
        } else if (result.reason === 'duplicate') {
          setStatus('duplicate')
        } else {
          setStatus('error')
        }
      } catch (error) {
        console.error(error)
        setStatus('error')
      } finally {
        setIsLoading(false)
      }
    },
  })

  return (
    <div className=" relative w-full lg:w-100 rise-in">
      <emailForm.Field
        name="email"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid

          return (
            <Field>
              <Input
              id="newsletter-email"
                name={field.name}
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value)
                  if (status !== 'idle') setStatus('idle')
                }}
                onBlur={field.handleBlur}
                aria-invalid={isInvalid || status === 'duplicate'}
                type="text"
                autoComplete="off"
                disabled={isLoading}
                placeholder="put it here"
                autoCapitalize="off"
                className={`relative border placeholder:text-black/40 border-black transition-shadow focus-visible:ring-4 focus-visible:ring-[#FADE3E] ${
                flash ? 'ring-4 ring-[#FADE3E]' : ''
  }`}
              />

              {isInvalid && <FieldError className = "rise-in" errors={field.state.meta.errors} />}

              <div className = "text-center rise-in" aria-live="polite">
                {status === 'error' && (
                  <p className="text-red-500 mt-2">
                    There was an error submitting your email. Please try again.
                  </p>
                )}
                {status === 'duplicate' && (
                  <p className="rise-in mt-2">
                    You're already on the list. Nothing more to do!
                  </p>
                )}
                {status === 'success' && (
                  <p className="rise-in mt-2">You're locked in!</p>
                )}
              </div>
            </Field>
          )
        }}
      />

      <Button
        disabled={isLoading}
        onClick={emailForm.handleSubmit}
        type="submit"
        className="bg-transparent right-0 top-0 text-black border-black border hover:bg-black/10 cursor-pointer absolute"
      >
        {isLoading ? 'Submitting' : 'Submit'}
        {isLoading && <Spinner />}
      </Button>
    </div>
  )
}

interface ModalProps {
  item: string,
  inStock: boolean,
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const itemTypes = ['Prints', 'Original Painting', 'Both']


const notificationSchema = z.object({
    email: z.email('Please enter a valid email address'),
    itemType: z.string().refine((v) => itemTypes.includes(v), 'Please select an option.'),
    newsletter: z.boolean(),
    item: z.string(),
})

export const ProductNotifyModal = ({item, setOpen, inStock} : ModalProps) => {

  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<Status>('idle')

  const hash = useRouterState({ select: (s) => s.location.hash })
  const [flash, setFlash] = useState(false)
  const [productType, setProductType] = useState('')
  const [checked, setChecked] = useState(false)


  useEffect(() => {
    if (hash !== 'newsletter') return

    const input = document.getElementById(
      'newsletter-email',
    ) as HTMLInputElement | null

    input?.focus({ preventScroll: true })

    setFlash(true)
    const timer = setTimeout(() => setFlash(false), 1800)
    return () => clearTimeout(timer)
  }, [hash])

  const notificationForm = useForm({
    validators: { onSubmit: notificationSchema },
    defaultValues: {
      email: '',
      itemType: '',
      newsletter: false,
      item: item,
    },

    onSubmit: async ({ value }) => {
      setIsLoading(true)
      setStatus('idle')

      try {
        const result = await submitNotificationAlerts({ data: value as any })
        console.log(result)

        if (result.success) {
          notificationForm.reset()
          setStatus('success')
          setOpen(false)
        } else if (result.reason === 'duplicate') {
          setStatus('duplicate')
        } else {
          setStatus('error')
        }
      } catch (error) {
        console.error(error)
        setStatus('error')
      } finally {
        setIsLoading(false)
        

      }
    },
  })

  return (
    <div className = "overflow-y-hidden">
        <div className='w-screen bg-black/50 z-50 fixed h-full '></div>

    <div className='flex w-full h-full justify-center items-center p-10'>
    <div className = "rise-in lg:w-auto w-full items-end bg-white rounded-2xl z-100 h-auto border fixed top-100 border-black/30 p-5">
        <div onClick = {() => {setOpen(false)} }className = "z-1000 cursor-pointer flex w-full justify-end"><X className='absolute'></X></div>
      <h1 className = "rise-in text-3xl font-bold w-5/6">Get notified when {item} drops.</h1>
      <p className = "rise-in mt-5 text-black/80">Choose what items u want to recieve notifications for</p>
       <FieldGroup>

    <div className = " rise-in ">

      <notificationForm.Field
      name = "itemType"
      children={(field)=> {
        
        const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
        
        return(

          <Field>              
      <Select required = {true} value = {field.state.value} onValueChange={field.handleChange} >
                        <SelectTrigger disabled = {isLoading} className="w-full py-5 cursor-pointer border-black">
                            <SelectValue placeholder="Select an item type"/>
                                                    </SelectTrigger>
                        <SelectContent className = "z-1000" >
                                <SelectGroup >
                                <SelectLabel>Select an item type</SelectLabel>
                                
                                <SelectItem key={1} value={"Prints"}>
                                        Prints
                                    </SelectItem>
                                    <SelectItem disabled = {!inStock} key = {2} value={"Original Painting"}>
                                        Original Painting  
                                    </SelectItem>
                                    <SelectItem disabled = {!inStock} key = {2} value={"Both"}>
                                        Both  
                                    </SelectItem>
                                </SelectGroup>
                        </SelectContent>
                    </Select>
              {isInvalid && <FieldError className = "rise-in" errors={field.state.meta.errors} />}
              </Field>
                    
                    )}}

                    />
                    
                    </div>

    <div className=" relative w-full lg:w-full rise-in">
            <label className = "rise-in pb-2 text-black/80">Enter your email</label>

      <notificationForm.Field
        name="email"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid

          return (
           
            <Field>
              <Input
              id="newsletter-email"
                name={field.name}
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value)
                  if (status !== 'idle') setStatus('idle')
                }}
                onBlur={field.handleBlur}
                aria-invalid={isInvalid || status === 'duplicate'}
                type="text"
                autoComplete="off"
                disabled={isLoading}
                placeholder="put it here"
                autoCapitalize="off"
                className={`relative border placeholder:text-black/40 border-black transition-shadow focus-visible:ring-4 focus-visible:ring-[#FADE3E] ${
                flash ? 'ring-4 ring-[#FADE3E]' : ''
  }`}
              />

              {isInvalid && <FieldError className = "rise-in" errors={field.state.meta.errors} />}

              <div className = "text-center rise-in" aria-live="polite">
                {status === 'error' && (
                  <p className="text-red-500 mt-2">
                    There was an error submitting your email. Please try again.
                  </p>
                )}
                {status === 'duplicate' && (
                  <p className="rise-in mt-2">
                    You're already on the list. Nothing more to do!
                  </p>
                )}
                {status === 'success' && (
                  <p className="rise-in mt-2">You're locked in!</p>
                )}
              </div>
            </Field>
          )
        }}
      />

      
      <notificationForm.Field
      name = "newsletter"
      children={(field)=> {return(
      <Field orientation="horizontal">
        <Checkbox checked={field.state.value} onCheckedChange={(v) => field.handleChange(v === true)} 
        className = "cursor-pointer border-black/70 " 
        id="terms-checkbox-basic" name="terms-checkbox-basic" />
        <FieldLabel htmlFor="terms-checkbox-basic">
          I want to recieve promo codes, shop updates, and info on your upcoming exhibitions.
        </FieldLabel>
      </Field>
      )}}/>
    </div>

    <Button
        disabled={isLoading}
        onClick={notificationForm.handleSubmit}
        type="submit"
        className="bg-[#FAD305] z-100 right-0 top-0 text-black border-black border hover:bg-black/10 cursor-pointer "
      >
        {isLoading ? 'Submitting' : 'Submit'}
        {isLoading && <Spinner />}
      </Button>
          </FieldGroup>


    </div>
    </div>
    </div>
  )

}