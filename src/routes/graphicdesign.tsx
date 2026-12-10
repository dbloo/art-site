import { createFileRoute } from '@tanstack/react-router'
import { ConstructionPage } from '#/components/ui/construction'
import {ArrowRight} from "lucide-react"
import {useEffect, useState} from "react"
import {Link} from "@tanstack/react-router"
import {flyers} from "@/siteinfo/flyers"
import {coverart} from "@/siteinfo/coverart"
import {logos} from "@/siteinfo/logos"

export const Route = createFileRoute('/graphicdesign')({
  component: RouteComponent,
})

const images = [
  '/assets/products/flatground.JPG',
  '/assets/products/goldback.jpeg',
  '/assets/products/heavy.jpg',]


  

  const flyerImages = flyers.slice(1).map((f) => f.thumbnail)
  const coverImages = coverart.slice(1).map((f) => f.thumbnail)
  const logoImages = logos.slice(1).map((f) => f.thumbnail)

const Card = ({title, images} : {title: string, images: string[] }) => {
    const [index, setIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % images.length)
    }, 1000)

    return () => clearInterval(interval)
  }, [images.length])
  return (
    <div className='h-full cursor-pointer lg:h-100 w-full flex   pb-10   flex-col items-center justify-center gap-5'>
      <Link to ={`/${title.trim().trim().replace(/\s+/g, " ").toLowerCase()}`}>
      <div className='relative w-full h-100 lg:h-120 flex text-white hover:text-[#FAD305] transition-all hover:-translate-y-1  ease-in-out  text-center items-center justify-center'>
      <div className='grid  grid-cols-3 w-100 lg:grid-cols-3 gap-5 '>
                  <div  className='w-100 h-100 lg:h-120 relative rounded-2xl bg-cover items-center justify-center bg-center shadow-lg  cursor-pointer  ease-in-out overflow-hidden'>

  
          <>

            <div className="absolute  inset-0 bg-linear-to-t from-black/80 via-black/10 w-full h-full bottom-0 z-10 to-transparent"></div>


            {images.map((src, i) => (
            <img
              key={src}
              src={src}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
                i === index ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}

            </>
          
            </div>

      </div>
      <div className = " absolute flex z-100 flex-row -bottom-40 justify-between items-center p-8 w-full h-full" >
            <h1 className='text-5xl rise-in   font-black'>{title}</h1>
            <ArrowRight className=' z-100  transition-all '></ArrowRight>
            </div>
            </div>
            </Link>

    </div>
  )
}

function RouteComponent() {

  

      const construction = false;

  if (construction )return <ConstructionPage/>


  return (
  
  
  <div className ='rise-in  items-center justify-center  gap-5 px-10 pt-30 lg:p-60   w-full h-auto '>

    <h1 className = "lg:text-6xl text-5xl font-black">Graphic Design</h1>

    <hr className='my-10'/>

    <div className = " grid grid-cols-1 mt-10 lg:mt-30  lg:grid-cols-3">

    <Card title = "Flyers" images = {flyerImages}/>

    <Card title = "Logos" images = {logoImages}/>

    <Card title = "Coverart" images = {coverImages}/>
    </div>

  </div>)
}
