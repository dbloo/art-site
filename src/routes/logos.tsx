import { createFileRoute } from '@tanstack/react-router'
import {Gallery} from "#/components/ui/gallery"
import {logos} from "@/siteinfo/logos"
import {Button} from "#/components/ui/button"
import {ChevronLeft} from "lucide-react"
import {Link} from "@tanstack/react-router" 

export const Route = createFileRoute('/logos')({
  component: RouteComponent,
})


function RouteComponent() {
  return (<div className='w-screen h-auto p-5 lg:px-60 py-30  lg:py-40'>
                    <Link className = "w-25 " to = {`/graphicdesign`}><Button className = " cursor-pointer hover:bg-black/10 justify-baseline items-center w-25 -z-10  bg-white text-black border border-black"><ChevronLeft></ChevronLeft>Back </Button></Link>

    <div className='border mt-5 border-black rounded-2xl  p-3 lg:p-8 '>
        
    <h1 className='lg:text-6xl text-4xl  font-black mb-2'>Logos</h1>
    <p className='text-lg font-light lg:text-xl opacity-60 mb-5'> The face of ur brand</p>

    <hr/>
    <Gallery title = "logo" paintings = {logos}/>

</div>
    
    
    </div>)
}
