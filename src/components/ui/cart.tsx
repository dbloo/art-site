import { useCart } from '#/context/CartContext'
import {Button, StyledButton} from "@/components/ui/button"
import { useForm } from '@tanstack/react-form'

import {Link} from "@tanstack/react-router"
import {Trash2, Lock} from "lucide-react"
import { Input } from './input'
import { Spinner } from './spinner'
import { Field, FieldError } from '@/components/ui/field'
import { z } from 'zod'
import { useState, useEffect} from 'react'
import { submitCouponCode } from '#/serverFunctions/coupon'
import {Timer} from './limitedrelease'
import { shippingCents, SHIPPING_COUNTRIES } from '@/lib/shipping'








import type { CartItem } from '#/context/CartContext';

type Status = 'idle' | 'success' | 'duplicate' | 'error' | 'incorrect'




export function Cart () {


    const { cart, removeFromCart, subtotal,setDiscount, applyDiscount, discount, addToCart, isLoading, setIsLoading, clearCart } = useCart();

   
      const [status, setStatus] = useState<Status>('idle')

        const [address, setAddress] = useState({
          name: '', line1: '', line2: '', city: '', state: '', postal_code: '', country: 'US',
        })
        const [checkoutError, setCheckoutError] = useState('')

        useEffect(() => {
          fetch('/api/location')
            .then((r) => r.json())
            .then((loc) => setAddress((a) => ({
              ...a,
              country: SHIPPING_COUNTRIES.includes(loc.country) ? loc.country : a.country,
              postal_code: a.postal_code || loc.zip,
            })))
            .catch(() => {})
        }, [])

        const hasOriginal = cart.some((i: CartItem) => i.productType === 'original')
        const shipping = address.postal_code.length >= 3
          ? shippingCents(address.country, address.postal_code, hasOriginal) / 100
          : null
    

  
    const couponForm = useForm({
        defaultValues: {
            code: '',
        },

        onSubmit: async ({value}) => {
            setIsLoading(true);

            try {
                const code = await submitCouponCode({data: value as any}) 
                if(code?.success) {
                    setStatus('success')
                    setDiscount( parseFloat(code.offer[0].offer))
                    applyDiscount();
                } else if (code?.reason == "duplicate"){
                                        setStatus('duplicate')
                                        


                } else if (code?.reason == "incorrect") {
                                  setStatus('incorrect');

                }
                setIsLoading(false)
            }catch (e){
                setIsLoading(false);
                setStatus('error');
            }
        }

    })

   async function handleCheckout() {
  const { name, line1, city, postal_code } = address
  if (!name || !line1 || !city || !postal_code) {
    setCheckoutError('Please fill in your shipping address.')
    return
  }

  setCheckoutError('')
  setIsLoading(true)
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cart,
        address,
        code: status === 'success' ? couponForm.state.values.code : undefined,
      }),
    })
    const data = await res.json()
    if (!data.url) throw new Error(data.error ?? 'Checkout failed')
    window.location.href = data.url
  } catch (e) {
    setIsLoading(false)
    setCheckoutError(e instanceof Error ? e.message : 'Checkout failed')
  }
}



    return(
    
    <div className='rise-in py-40  h-auto '>

                        

        <div className={`w-screen  h-full flex flex-col  z-100 p-3  lg:px-60 gap-5 lg:justify-center  `}>
                        {cart.length == 0 ? (<>

                        <div className = "flex flex-row justify-between">
            <h1 className='text-black text-4xl font-black '>YOUR CART </h1>

            </div>

                        <div className='w-full text-center flex flex-col lg:p-8 p-3 rounded-2xl bg-white h-full border border-black '>


                            <h1 >Theres nothing here.</h1>
                        </div>
                        
                        </>):(<>

            <div className = "flex flex-row justify-between items-center">
                <h1 className='text-black text-4xl font-black '>YOUR CART </h1>
                        <Button disabled = {isLoading} onClick = {() => clearCart()}className = "  cursor-pointer hover:bg-black/10 justify-baseline items-center w-23   text-xs bg-white text-black border border-black">Clear Cart </Button>

            </div>



            <div className='w-full relative flex flex-col lg:p-8 p-3  px-3 pt-8 rounded-2xl   bg-white h-full border border-black '>
                {isLoading && <div className = "w-full h-full flex  items-center justify-center"><div className='absolute justify-center items-center  top-0 left-0 rounded-2xl bg-black opacity-20 z-100 w-full h-full'></div><Spinner  className=' fixed  mt-100 size-10  z-100 '></Spinner></div>}

                {cart.map((item:CartItem, i:number)=> { 



                return(
                
                <div className='w-full'>    


                <div className = "grid grid-cols-3 w-full">
                    

                    <div className='flex flex-col   gap-5 lg:w-50 w-full items-center'>
                        <p className='opacity-40 text-xs font-light '>Item:</p>

                   <Link to ={`/print/${item.slug}`}><img onContextMenu={(e) => e.preventDefault()} draggable = {false} className = " hover:-translate-y-1 duration-300 transition-all rounded-lg shadow-md w-20 " src = {item.image}></img></Link>
                   

                                           <h1 className='text-sm opacity-50 font-medium text-center items-center'>{item.name}</h1>

                   <h1 className=' font-light text-center text-sm'>[{item.selectedSize}] {item.productType} </h1>                                 

                    
                    </div>
                   
                                            <div className='flex flex-col items-center text-center gap-16 '>

                            <p className='opacity-40 text-xs font-light'>Quantity:</p>

                            

                            <div className = "flex flex-col gap-16 items-center">

                    {item.productType != "original" && 

                                                <div className="flex items-center gap-2">
            <Button disabled = {isLoading} onClick = {()=>removeFromCart(item.id, item.selectedSize ? item.selectedSize : "", item.productType)} color = "white" className = {` size-5 lg:size-7 bg-white border border-black text-black cursor-pointer `}> - </Button>
            <span className={`tabular-nums`}>{item.quantity}</span>
            <Button disabled = {isLoading} onClick = {()=>addToCart(item)} color = "white" className = {` size-5 lg:size-7 bg-white border border-black text-black cursor-pointer `}> +</Button>


        </div>

                    }

                                                  <div className = "cursor-pointer"><button disabled = {isLoading}><Trash2 className = {` ${isLoading ? "opacity-30":""} cursor-pointer`} onClick={()=>removeFromCart(item.id, item.selectedSize ? item.selectedSize : "", item.productType, true)}size="20"/></button></div>

                                                </div>

                            </div>

                             <div className='flex flex-col  w-full h-full items-center gap-16 '>
                                <p className='opacity-40 text-xs font-light '>Price:</p>
                                            <h1 className='text-xl lg:text-3xl'>${item.price.toLocaleString()}<span className='text-sm opacity-50'>  x  {item.quantity}</span></h1>
                                            </div>

                                                              

                    
                    </div>


                                        
                                        <hr className='my-10 w-full '></hr>                


                    </div>

                )
            }
                    
                
                
                )}

         

                
                <div className = "flex flex-row lg:pr-40  gap-5 mb-15 lg:justify-end w-full ">
                  <h1 className = "text-3xl lg:text-4xl ">Subtotal: </h1>
                  <h1 className={`${discount > 0 ? "line-through opacity-30 font-light " : ""}text-3xl lg:text-4xl  `}> ${subtotal.toLocaleString()}</h1>
                {discount > 0 && <h1 className='text-3xl lg:text-4xl  '> ${discount > 0 ? ((subtotal - (subtotal *discount))).toLocaleString() : (subtotal + (shipping?.toFixed(2) ? shipping?.toFixed(2) : 0).toLocaleString())}</h1>}
                </div>

                <div className = "flex flex-col">

                 {/* <div className=" relative w-full justify-end flex lg:w-100 rise-in">
                      <couponForm.Field
                        name="code"
                        children={(field) => {
                          const isInvalid =
                            field.state.meta.isTouched && !field.state.meta.isValid
                
                          return (
                            <Field>
                                <label htmlFor={field.name} className="font-light">
                          Discount Code
                        </label>
                              <Input
                              id="discount-code"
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
                                className={`relative border placeholder:text-black/40 border-black/70 transition-shadow focus-visible:ring-4 focus-visible:ring-[#FADE3E]`}
                              />
                
                              {isInvalid && <FieldError errors={field.state.meta.errors} />}
                
                              <div className = "text-center mb-5 " aria-live="polite">
                                {status === 'error' && (
                                  <p className="text-red-500 rise-in mt-2">
                                    There was an error submitting your code. Please try it again.
                                  </p>
                                )}
                                {status === 'duplicate' && (
                                  <p className="rise-in mt-2">
                                    {'This code has already been redeemed </3'}
                                  </p>
                                )}
                                {status === 'success' && (
                                  <p className="rise-in mt-2">{discount * 100}% discount successfully applied :D</p>
                                )}

                                {status === 'incorrect' && (
                                  <p className="text-red-500 rise-in mt-2">The code you entered was invalid.</p>
                                )}
                                
                              </div>
                            </Field>
                          )
                        }}
                      />

                                          
                
                      <Button
                        disabled={isLoading}
                        onClick={couponForm.handleSubmit}
                        className="bg-transparent right-0 top-9 text-black border-black/80 border hover:bg-black/10 cursor-pointer absolute"
                      >
                        {isLoading ? 'Submitting' : 'Submit'}
                        {isLoading && <Spinner />}
                      </Button>
                    </div> */}

                      <div className="flex mb-5 flex-col gap-2 lg:w-100  w-full">
                        <p className="font-light">Ship to</p>
                        <select
                          value={address.country}
                          onChange={(e) => setAddress({ ...address, country: e.target.value })}
                          className="border border-black/60 rounded-md p-2"
                        >
                          {SHIPPING_COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                        </select>
                        <div className='gap-2  flex flex-col'>
                        {([
                          ['name', 'Full name'], ['line1', 'Address'], ['line2', 'Apt (optional)'],
                          ['city', 'City'],
                        ] as const).map(([key, label]) => (
                          <Input
                            key={key}
                            placeholder={label}
                            aria-label={label}
                            value={address[key]}
                            onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
                            className = "border-black/60"
                          />
                        ))}

                      <div className='flex flex-row gap-3'>
                        {([
                           ['state', 'State / province'], ['postal_code', 'ZIP / postal code'],
                        ] as const).map(([key, label]) => (
                          <Input
                            key={key}
                            placeholder={label}
                            aria-label={label}
                            value={address[key]}
                            onChange={(e) => {setAddress({ ...address, [key]: e.target.value });}}
                            className = "border-black/60"
                          />
                        ))}

                        </div>

                        <p>{shipping === null ? '' : `Shipping: $${shipping.toFixed(2)}`}</p>
                        {checkoutError && <p className="text-red-500">{checkoutError}</p>}
                      </div>
                      </div>
                    </div>

                                    <StyledButton onClick = {handleCheckout} disabled = {isLoading} className=' bg-[#FAD305] w-full mb-3'>Proceed to Checkout</StyledButton>



                <div className = "mx-5 mt-3 lg:mt-5 opacity-50 w-full items-center justify-center flex">
                    <div className=' flex w-45 gap-0 items-center relative flex-row'>
                        <div className='flex flex-row gap-2 items-center'>
                    <Lock size={12}></Lock>
                    <p className=' font-light  text-sm opacity-70'>Powered by</p>
                    </div>
                    <img className = " mt-1 opacity-60 w-10" src = "./stripe.png"></img>
                    </div>
                    </div>

            </div>

            
                </>)}

                <p className='text-black/80'>Got questions about collecting art? <Link className='underline' to = "/faqs">View our FAQs</Link></p>


            <div className='mt-20 flex flex-col w-full gap-10 '>
                
                <div className = "opacity-80 flex flex-col gap-2">
                <h1 className='font-extrabold text-2xl lg:text-3xl '>SHIPPING POLICY:</h1>

                 <hr className = "mt-5 border-black/40"></hr>

                   <p className='font-light mt-10'> <strong>Domestic Orders (U.S.):</strong> 5-10 Business Days</p>

                    <p className='font-light'><strong className='font-medium'>Interational Orders:</strong> 10-15 Business Days</p>
                    </div>

                    <p className='font-light'>Original artwork and merchandise orders can take from <strong>2 to 4 weeks </strong> to fufill depending on package weight and delivery location.</p>
            
            </div>

            <div className='mt-5 flex flex-col w-full gap-10 '>
                
                <div className = "mt-10 opacity-80 flex flex-col gap-2">
                <h1 className='font-extrabold  text-2xl lg:text-3xl'>RETURNS & REFUNDS POLICY:</h1>

                <hr className = "mt-5 border-black/40"></hr>

                   <strong className='text-2xl mt-10'> Original Artworks</strong>

                    <p className='font-light'>{`All original works are one-of-a-kind and sold as final sale. Because of their unique nature, we do not accept returns or exchanges on originals except in cases of damage during shipping (see below).`}</p>

                     <strong className='text-2xl mt-5'> Prints </strong>

                    <p className='font-light'>{`We accept returns on prints within 14 days of delivery, provided the item is unused and in its original packaging, free of damage, marks, or alterations and accompanied by proof of purchase (order number or receipt)`}</p>

                    <p className='mt-5 font-light'>To start a return, contact us at <strong className='font-bold'>art@dominicbloomfield.com</strong>  with your order number and reason for return. Once approved, we'll provide return instructions. Return shipping costs are the responsibility of the customer unless the return is due to our error (wrong item shipped, defect, etc.). Refunds are issued to the original payment method within 5–10 business days of us receiving the returned item</p>

                    <strong className='text-2xl mt-5'> Damaged or Defective Items </strong>

                    <p className='font-light'>{`If your artwork arrives damaged or defective, contact us within 48 hours of delivery with your order number and photos of the damaged item and packaging. We'll arrange a replacement, repair, or full refund at no cost to you, including return shipping if applicable.`}</p>
                    </div>

                                
            </div>

            

        </div>

        


    </div>)
}