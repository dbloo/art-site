import { createFileRoute, Link } from '@tanstack/react-router'
import { products, sellingPrints } from '#/siteinfo/products'
import { EmailCapture } from '#/components/ui/emailCapture'
import { isOnSale, SALE } from '#/components/ui/sale'
import {TimedRelease} from '#/components/ui/limitedrelease'
import { Clock } from 'lucide-react'

export const Route = createFileRoute('/prints')({
  component: RouteComponent,
})

function RouteComponent() {

  const notForSale = false;
  const prints = products.prints.filter((p)=>  sellingPrints.includes(p.name) || p.timedRelease.set == true)

  if (notForSale) {
      return (<div className='rise-in items-center justify-center flex flex-col  gap-5 px-5 pt-40 lg:py-60 text-center  w-screen h-1/2 '>
        <span className='text-6xl p-2 font-black bg-[#FADE22]'>Sorry,</span>
        <h2 className='lg:text-4xl text-4xl font-black '> I'm not selling any prints rn.</h2>
        <p className='mb-10'>Drop your email below to get notified as soon as I release new work.</p>
        <EmailCapture/>
  
      </div>)}

  return (
  
    <div className='-z-100 rise-in w-full h-auto py-10 p-5 lg:px-60 lg:py-20'>
      <div className='pt-30 relative items-center justify-center flex flex-col'>
                <img onContextMenu={(e) => e.preventDefault()} draggable = {false} className = "w-60 top-17 lg:w-80 absolute lg:top-12" src= "/assets/graphics/graphic3.svg"></img>

      <div className = " w-full border border-black rounded-2xl  px-3 py-5  lg:p-8 "> 
        <div className=' '> 
          <div className='flex flex-col mb-10'>
                <h1 className='lg:text-7xl text-4xl font-black mt-2 '>Prints</h1>
                <p className='text-lg opacity-70 font-light mb-5'>Printed on archival fine-art paper. </p>

                <hr className=''></hr>
                </div>
                </div>

<div className='grid grid-cols-1 relative not-visited:lg:grid-cols-3 gap-8'>
        {prints.reverse().map((print, e) => {
           

          if(print.timedRelease.to.getTime()  < new Date().getTime() && print.timedRelease.set ==true ){print.timedRelease.set = false}
          return(
        
        
        <>
        
    
        {print.timedRelease.set ?   
        (<TimedRelease className = "  border-black shadow-lg rounded-2xl lg:mx-7 mx-4 my-50 absolute text-sm w-70  " from = {print.timedRelease.from} to = {print.timedRelease.to} item = {print.name}><Clock size= {15}/></TimedRelease>):(<>

        <div className='pb-10 relative h-full '><Link className = "h-full" to = {`/print/${print.slug}`}><div style={{backgroundImage: `url(${print.thumbnail})`}} className = "shadow-lg  hover:-translate-y-1 hover:brightness-70 transition-all ease-in-out  bg-cover bg-center rounded-2xl w-full h-100 lg:h-120"></div>
        <h1 className='text-3xl lg:text-left text-center font-bold mt-5 mb-5'>{print.name}</h1>
        <div className = "flex flex-row justify-between w-full">
          <div className = "flex flex-row items-center text-center gap-3 mr-10 justify-center">
                From {isOnSale && <p className = "lg:text-xl text-lg  line-through decoration-2 lg:decoration-2 opacity-30 font-light mt-10 mb-10 text-center">${ (print.prints[0].price)}</p>}
                <p className={`lg:text-2xl text-xl ${isOnSale ? " bg-[#FAD305]": ""}  lg:font-BOLD mt-10 mb-10 text-center`}>${( isOnSale ? (print.prints[0].price - (print.prints[0].price * SALE.percentOff /100 )) : print.prints[0].price).toLocaleString()}</p>
                </div></div></Link>
          </div>
          </>)}

        </>
        )}
        
        
        
      
      )}  
    </div>
    </div>
    </div>
    
    </div>
    
  )
}
