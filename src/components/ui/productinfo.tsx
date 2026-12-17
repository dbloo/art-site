import { products, sellingPrints } from '@/siteinfo/products'
import { items } from '@/siteinfo/gallery'
import {flyers} from '@/siteinfo/flyers'
import { useState, useEffect } from 'react'
import {getStock} from "@/serverFunctions/stock"
import { StyledButton, Button} from './button'
import {QuantitySelector} from "./quantityselector"
import {Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectValue, SelectTrigger} from './select'
import {Spinner} from './spinner'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useNavigate, useRouter, useCanGoBack } from '@tanstack/react-router'
import { useCart } from '#/context/CartContext'
import {GalleryCarousel} from './carousel'
import {isOnSale, SALE} from './sale'
import { applySale } from './sale'
import {Timer} from './limitedrelease'
import { NotFound } from './notfound'
import { BellDot } from 'lucide-react'
import { ProductNotifyModal } from './emailCapture'



type Item = {
    id: number;
    name: string;
    slug: string;
    medium: string;
    size: string;
    images: string[];
    description: string;
    year: string;
    thumbnail: string;
    isSeries: boolean;
    series?: string;
    limitedEdition?: boolean;
    forSale?: boolean;
    price?: number;
    from: string;
    to: string;

  
}

export function ProductInfoPrints ({slug} : {slug: string}) {

    const [quantity, setQuantity] = useState(1);


    const {addToCart, setStatus, isLoading, status, isItemInCart} = useCart();

    useEffect(() => {
        setStatus('');
    }, [slug]);



    const [product, setProduct] = useState(products.prints.find((product) => product.slug === slug));

        const to = product?.timedRelease.to 
        const from = product?.timedRelease.from
        const now = new Date()
        const listed = sellingPrints.includes(product?.name)

    const [selling, setSelling] = useState(product?.timedRelease.set ? (((to.getDate()  >= now.getDate() && from.getDate() <= now.getDate()) && (to.getTime() >= now.getTime() && from.getTime() <= now.getTime()))  ) : false ||  listed)
    const productID = product?.id
    

    const navigate = useNavigate();


    
 

 
  const [selectedSize, setSelectedSize] = useState(product?.prints[0].sizes ?? '')

const unitPrice = product?.prints.find((p) => p.sizes === selectedSize)?.price ?? 0
const unitSalePrice = applySale(unitPrice, product?.slug ?? '')
const discounted = unitSalePrice < unitPrice

const total = unitSalePrice * quantity
const fullTotal = unitPrice * quantity

const [emailModal, displayEmailModal] = useState(false)

const fmt = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 })
    const [loading, setLoading] = useState(false);

    

    function getTitleClass(title: string) {
        const len = title.length;
        if (len <= 8) return "text-5xl";
        if (len <= 14) return "text-4xl";
        if (len <= 20) return "text-xl";
        return "text-xl";
}


    const handleAddToCart = async () => {
        setStatus('');

        const item = {

            id: product ? product.id : 0,
                name: product ? product.name : " ",
                selectedSize: selectedSize,
                price: unitSalePrice,
                image: product ? product.images[0] : "",
                quantity: quantity,
                productType: "print",
                productImage: product?.productImage,
                slug: product ? product.slug : "",
        }


        addToCart(item);
        setTimeout(()=> {setStatus("")},7000)


                        
       
    }

    

    if (!product) return <NotFound/>

    return (
        <>                    {emailModal &&<ProductNotifyModal inStock = {selling} setOpen = {displayEmailModal} item = {product.name}></ProductNotifyModal>} 

        <div className='rise-in lg:w-screen w-full mb-30 h-full lg:h-auto justify-center flex items-center transition-all ease-in-out duration-75'>

        
        <div className="justify-center w-full lg:pt-30 pt-25 h-auto  relative  flex flex-col  gap-5 lg:px-60  p-5 ">
            <Link className = "w-25"to = {`/prints`}><Button className = " cursor-pointer hover:bg-black/10 justify-baseline items-center w-25 -z-10  bg-white text-black border border-black"><ChevronLeft></ChevronLeft>Back </Button></Link>

        <div className='   overflow-clip relative w-full gap-5 h-auto lg:h-5/6 flex flex-col lg:flex-row lg:p-8 p-5 border z-1000 bg-white  border-black rounded-2xl'>

                              <div className = "font-light py-5 text-center text-black/50 flex flex-col">{product.timedRelease.set && <div>{product?.timedRelease.to.getTime()  > new Date().getTime()  ? (<p className = {``}>Available until {product?.timedRelease.to.toDateString()}</p>) :(<p className = {``}>Available on {product?.timedRelease.from.toDateString()}</p>)}</div>}
                <div className={` relative ${product.timedRelease.set ? "mt-5": "mt-0"}`}><GalleryCarousel images = {product ? product?.images: []}></GalleryCarousel>
 
                    <div className={`${product?.timedRelease.to.getTime()  > new Date().getTime() ? "spin-glow": ""}`}></div>
                
                </div>
                </div>

                {product?.timedRelease.to.getTime()  > new Date().getTime() && <div className=''><Timer className = "p-5 mb-10 items-center justify-center -z-10 text-xl lg:text-2xl  absolute left-0 text-center w-full top-0 rounded-none" from = {product.timedRelease.from} to = {product.timedRelease.to}/></div>}
      
            <div className = {`lg:ml-10  ${product.timedRelease.set ? "lg:mt-10": "mt-0"} flex flex-col gap-5 text-left`}>
                <h1 className='text-4xl text-center rise-in lg:text-6xl  lg:text-left font-bold '>{product?.name}</h1>
                <p className='opacity-60 font-light'>Printed onto acid-free archival paper via a high-resolution digital ink-jet that offers unrivaled UV resistance and color depth.</p>
                {product?.description && <p>{product.description}</p>}

            <hr className=' w-full border-black/30 mb-5'/>
 
                                <div className='flex flex-row gap-5'>
                    <Select onValueChange={setSelectedSize} defaultValue={product?.prints[0].sizes}>
                        <SelectTrigger disabled = {loading || !selling} className="w-full py-5 cursor-pointer border-black">
                            <SelectValue placeholder="Select a size"/>
                                                    </SelectTrigger>
                        <SelectContent >
                                <SelectGroup >
                                <SelectLabel>Select a Size</SelectLabel>
                                
                                {product?.prints.map((print) => (
                                    <SelectItem key={print.sizes} value={print.sizes}>
                                        {print.sizes}
                    
                                        
                                        
                                    </SelectItem>
                                ))}
                                </SelectGroup>
                        </SelectContent>
                    </Select>
                <QuantitySelector disabled = {isLoading || !selling} setQuantity ={setQuantity} quantity={quantity}/>
                </div>

                { selling ? (<div className={`}rise-in flex flex-row items-center text-center gap-5 ${discounted ?? "mr-10"} justify-center`}>
                {discounted && (
                    <p className="lg:text-5xl text-3xl line-through decoration-2 lg:decoration-3 opacity-30 font-light mt-10 mb-10 text-center">
                    ${fmt(fullTotal)}
                    </p>
                )}
                <p className="lg:text-6xl text-4xl lg:font-light mt-10 mb-10 text-center">
                    ${fmt(total)}
                </p>
                </div>):(
                    
                    <div className = "my-10 flex gap-5 flex-row w-full items-center justify-center">
                    
                    <div onClick = {()=> {displayEmailModal(true)}} className = "hover:-translate-y-0.5 cursor-pointer ease-in-out transition-all hover:brightness-110 flex flex-row  gap-5 border border-black/10 rounded-full  pr-5 items-center shadow-lg">
                    <span className="bg-[#FAD305] shadow-lg border-2 cursor-pointer hover:-translate-y-0.5 ease-in-out transition-all hover:brightness-110 border-black flex  size-8 items-center justify-center rounded-full ">
                        <BellDot size = {18} className = ""/>
                        </span><p className = "lg:text-lg text-xs ">Notify me when this item is available.</p></div></div>
                    )}




                <div className=' relative w-full flex flex-col'>
                <StyledButton disabled = {isLoading || !selling} onClick = {selling ? handleAddToCart : ()=>{}} color = " bg-[#FAD305]" className = {` ${selling ? "cursor-pointer" : "cursor-not-allowed"} border-black border w-full `}>{isLoading ? "Adding to your cart..." : !selling ? "Sorry this item currently isnt for sale." : "Add to your cart"}</StyledButton>
                {isLoading && <Spinner color="black" className = "z-10  top-2 right-5 absolute "></Spinner>}
                </div>
                 <p className={`${status ? "rise-in opacity-100": "translate-y-3 opacity-0"}  opacity-0 text-center mt-5 duration-100 transition-all`}>{status}</p>
                
            </div>
        </div>
        
        </div>
        </div>
        </>
    )
}

export function ProductInfoOriginals ({slug} : {slug: string}) {

    const [quantity, setQuantity] = useState(1);
    

    const product = products.paintings.find((product) => product.slug === slug);
    const [price, setPrice] = useState( product?.price);

    const discountPrice = price - (price * SALE.percentOff/100)
    const[selectedSize, setSelectedSize] = useState({size:product?.size, price: product?.price});
    const [stock, setStock] = useState(0);


       const [stockMap, setStockMap] = useState<Record<string, boolean>>({});

       async function fetchStock() {
            setFetchingStock(true)
            try {
                const s = await getStock({ data: product.name })
                const value = s ?? 0
                setStock(value)
                return value
            } catch (e) {
                console.error('Failed to fetch stock', e)
                setStock(0)
                return 0
            } finally {
                setFetchingStock(false)
            }
            }

    
      useEffect(() => {
        fetchStock();
        
      }, []);

      const {addToCart, setStatus, isLoading, status, isItemInCart} = useCart();

      const isInCart = isItemInCart(product.id ? product.id : 0, "original") ? true : false;
      const [fetchingStock, setFetchingStock] = useState(false);


      function getTitleClass(title: string) {
        const len = title.length;
        if (len <= 8) return "text-5xl";
        if (len <= 14) return "text-4xl";
        if (len <= 20) return "text-xl";
        return "text-xl";
}

    const handleAddToCart = async () => {
            
                
                 setStatus('')
  const current = await fetchStock()
  if (current <= 0) {
    setStatus('Sorry, this item is no longer available')
    return
  }


        const item = {

            id: product ? product.id : 0,
                name: product ? product.name : " ",
                selectedSize: selectedSize.size,
                price: isOnSale ? discountPrice : price ? price : 0,
                image: product ? product.images[0] : "",
                productImage: product ? product.productImage : "",
                quantity: quantity,
                productType: "original",
                slug: product ? product.slug : "",
        }


      


    



        
            addToCart(item);
            setTimeout(()=> {setStatus("")},7000)

        
                        
       
    
                        
       
    }

    if (!product) return <NotFound/>

     return (
        <div className='rise-in mb-30 lg:min-h-screen lg:w-screen w-full h-full lg:h-auto justify-center flex items-center transition-all ease-in-out duration-75'>

        <div className="justify-center w-full lg:pt-30 pt-25 h-auto  relative  flex flex-col  gap-5 lg:px-60  p-5 ">
            <Link className = "w-25"to = {`/originals`}><Button className = " cursor-pointer hover:bg-black/10 justify-baseline items-center w-25 -z-10  bg-white text-black border border-black"><ChevronLeft></ChevronLeft>Back </Button></Link>

        <div className='   w-full gap-5 h-auto lg:h-5/6 flex flex-col lg:flex-row lg:p-8 p-5 border z-1000 bg-white  border-black rounded-2xl'>


                <GalleryCarousel images = {product ? product?.images : []}></GalleryCarousel>
      
            <div className = "lg:ml-10 flex flex-col gap-5 text-left w-full">
                <h1 className={`text-4xl text-center lg:text-6xl  rise-in lg:text-left font-bold mt-5 w-full break-all ${getTitleClass(product.name)} `}>{product?.name}</h1>
                <p className='opacity-60 font-light w-full lg:w-150'>[{product?.year} |  {product?.size} | {product?.medium}] </p>

                                    <p>{product?.description}</p>

                

            <hr className=' w-full border-black/30 mb-5'/>

                <div className = {`rise-in flex flex-row items-center text-center gap-5 ${isOnSale ?? "mr-10"} justify-center`}>
                {isOnSale && <p className = "lg:text-5xl text-3xl  line-through decoration-2 lg:decoration-3 opacity-30 font-light mt-10 mb-10 text-center">${price?.toLocaleString()}</p>}
                <p className='lg:text-6xl text-4xl  lg:font-light mt-10 mb-10 text-center'>${isOnSale ? discountPrice.toLocaleString() : price?.toLocaleString()}</p>
                </div>

                <div className=' relative w-full flex flex-col'>
                <StyledButton disabled = {isLoading || stock == 0 || isInCart} onClick = {isLoading || stock != 0  && !isInCart ? handleAddToCart : () =>{}} color = " bg-[#FAD305]" className = {`${isLoading || stock == 0 || fetchingStock || isInCart ? "cursor-not-allowed" : "cursor-pointer"} border-black border w-full `}>{ fetchingStock ? "Checking the stock for this item..." : stock == 0 ? "Sorry, this item has already been sold."  : isLoading ? "Adding to your cart..." : isInCart ? "This item is in your cart." : "Add to your cart"}</StyledButton>
                {isLoading && <Spinner color="black" className = "z-10  top-2 right-5 absolute "></Spinner>}
                </div>
                 <p className={`${status ? "rise-in opacity-100": "translate-3 opacity-0"}  opacity-0 text-center mt-5 duration-100 transition-all`}>{status}</p>
                
            </div>
        </div>
        
        </div>
        </div>
    )
}

export function ItemInfoPaintings ({slug} : {slug:string}){

    

    const painting = items.paintings.find((painting) => painting.slug === slug);



      


      function getTitleClass(title: string) {
        const len = title.length;
        if (len <= 8) return "text-5xl";
        if (len <= 14) return "text-4xl";
        if (len <= 20) return "text-xl";
        return "text-xl";
}

    if (!painting) return <NotFound/>

    

     return (
        <div className='rise-in mb-30 lg:w-screen lg:min-h-200 w-full h-full lg:h-auto justify-center flex items-center transition-all ease-in-out duration-75'>

        <div className="justify-center w-full lg:pt-30 pt-25 h-auto  relative  flex flex-col  gap-5 lg:px-60  p-5 ">
            <Link className = "w-25" to = {`${painting?.isSeries ? `/series/${painting?.series}` : `/paintings`}`}><Button className = " cursor-pointer hover:bg-black/10 justify-baseline items-center w-25 -z-10  bg-white text-black border border-black"><ChevronLeft></ChevronLeft>Back </Button></Link>

        <div className='   w-full gap-5 h-auto lg:h-5/6 flex flex-col lg:flex-row lg:p-8 p-5 border z-1000 bg-white  border-black rounded-2xl'>
        

                <GalleryCarousel images = {painting ? painting?.images : []}></GalleryCarousel>
      
            <div className = "lg:ml-10 flex flex-col gap-5 text-left w-full">
                <h1 className={`text-4xl text-center lg:text-6xl  rise-in lg:text-left font-bold mt-5 w-full break-all ${getTitleClass(painting?.name)} `}>{painting?.name}</h1>

                <div className='flex flex-col gap-1'>
                <p className='opacity-80 font-light w-full lg:w-150'><strong>Year: </strong>{painting?.year} </p>
                <p className='opacity-80 font-light w-full lg:w-150'><strong>Size: </strong> [{painting?.size}] </p>
                <p className='opacity-80 font-light w-full lg:w-150'><strong>Medium: </strong>{painting?.medium}</p>
                <div className='opacity-80 font-light w-full lg:w-150 flex flex-col gap-2'>
                </div>
                </div>
                

            {painting?.description != "" && <><hr className=' w-full border-black/30 mb-5'/>

            <p>{painting?.description}</p></>}
 

               
                {/* {painting?.forSale && <StyledButton className = "mt-20" to={`/original/${painting.slug}`}>This painting is for sale <ChevronRight></ChevronRight></StyledButton>} */}
                
            </div>
        </div>
        
        </div>
        </div>
    )

}


export function ItemInfo ({list, slug} : {list?: Item[], slug:string}){

    const router = useRouter();
  const canGoBack = useCanGoBack();

  const handleBack = () => {
    if (canGoBack) {
      router.history.back();
    } else {
      // fallback if the user landed here directly (shared link, new tab)
      router.navigate({ to: "/" });
    }
  };

    const asset = list?.find((a) => a.slug === slug);



      


      function getTitleClass(title: string) {
        const len = title.length;
        if (len <= 8) return "text-5xl";
        if (len <= 14) return "text-4xl";
        if (len <= 20) return "text-xl";
        return "text-xl";
}

    if (!asset) return <NotFound/>
    

     return (
        <div className='rise-in mb-30 lg:w-screen lg:min-h-200 w-full h-full lg:h-auto justify-center flex items-center transition-all ease-in-out duration-75'>

        <div className="justify-center w-full lg:pt-30 pt-25 h-auto  relative  flex flex-col  gap-5 lg:px-60  p-5 ">
           <Button onClick={handleBack} className = " cursor-pointer hover:bg-black/10 justify-baseline items-center w-25 z-10  bg-white text-black border border-black"><ChevronLeft></ChevronLeft>Back </Button>

        <div className='   w-full gap-5 h-auto lg:h-5/6 flex flex-col lg:flex-row lg:p-8 p-5 border z-1000 bg-white  border-black rounded-2xl'>


                <GalleryCarousel images = {asset ? asset?.images : []}></GalleryCarousel>
      
            <div className = "lg:ml-10 flex flex-col gap-5 text-left w-full">
                <h1 className={`text-4xl text-center lg:text-6xl  lg:text-left font-bold mt-5 w-full break-all ${getTitleClass(asset?.name)} `}>{asset?.name}</h1>

                <div className='flex flex-col gap-1'>
                <p className='opacity-80 font-light w-full lg:w-150'><strong>Year: </strong>{asset?.year ?? ""} </p>
                <div className='opacity-80 font-light w-full lg:w-150 flex flex-col gap-2'>
                </div>
                </div>
                

            {asset?.description != "" && <><hr className=' w-full border-black/30 mb-5'/>

            <p>{asset?.description}</p></>}
 

               
                {/* {painting?.forSale && <StyledButton className = "mt-20" to={`/original/${painting.slug}`}>This painting is for sale <ChevronRight></ChevronRight></StyledButton>} */}
                
            </div>
        </div>
        
        </div>
        </div>
    )

}
