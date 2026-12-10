import { createContext, useState, useContext, useEffect  } from "react";
import {Spinner} from "@/components/ui/spinner"


interface CartProviderProps {
  children: React.ReactNode;
}

export interface CartItem {
  id: number;
  name: string;
  selectedSize?: string;
  productType: string;
  price: number;
  onSale?:boolean;
  quantity: number;
  [key: string]: any;
  slug: string; 
  inStock?: boolean;
  productImage?: string;
  isTimed?:boolean;
}

interface CartContextType {
  cart: CartItem[];
  subtotal: number;
  addToCart: (item: CartItem) => Promise<void>;
  removeFromCart: (
    productId: string,
    size: string,
    productType: string,
    forceRemove?: boolean
  ) => Promise<void>;
  clearCart: () => void;
  isItemInCart: (productId: number, productType?: string) => CartItem | undefined;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  setStatus: (status: string) => void;
  getCartSize: number,
  status: string,
  inStock: boolean,
  discount: number,
  applyDiscount: () => void
  setDiscount: (discount: number) => void;
  setIsInStock: (id: string, inStock: boolean) => void;
  productImage: string;
}


const defaultCartValue: CartContextType = {
  cart: [],
  subtotal: 0,
  addToCart: async () => {},
  removeFromCart: async () => {},
  clearCart: () => {},
  isItemInCart: () => undefined,
  isLoading: false,
  discount: 0,
  setDiscount: ()=>{},
  setIsLoading: ()=>{},
  getCartSize: 0,
  status: "",
  setStatus: ()=> {},
  setIsInStock: () => {},
  applyDiscount: ()=> {},
  inStock: false,
  productImage: ""
};
const CartContext = createContext(defaultCartValue);


export function CartProvider({children} : CartProviderProps) {


  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [discount, setDiscount] = useState(0);


  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      const savedCart = localStorage.getItem('cart');
      return savedCart ? JSON.parse(savedCart) : [];
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));

  }, [cart]);

  const addToCart = async (item:CartItem) => {
    setIsLoading(true);
    try{

    await new Promise(resolve => setTimeout(resolve, 800));   


    setCart((prevCart:any) => {


      
      const existingItem = prevCart.find(
        (cartItem:CartItem) => cartItem.id === item.id && cartItem.selectedSize === item.selectedSize && item.productType == cartItem.productType && cartItem.productImage == item.productImage
      );
  
      if (existingItem) {
        return prevCart.map((cartItem:CartItem) =>
          cartItem.id === item.id && cartItem.selectedSize === item.selectedSize && cartItem.productType == item.productType && cartItem.productImage == item.productImage
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        return [...prevCart, item];
      }

      

    });

    

  }catch (e){
    console.log(e)
      setStatus("Sorry, we couldn't add this item to your cart, please try again later");
      
  }
  setIsLoading(false);

    setStatus("Item successfully added to your cart!");



  };

  


  const isItemInCart = (productId:string, productType:any) => {

    return cart.find((item:any)=> 
      item.id === productId && 
      item.productType === productType &&
      (productType !== "print" )
      
    );
    
  };

  const removeFromCart = async (productId:any, size:any, productType:any, forceRemove = false) => {
    setIsLoading(true);

    await new Promise(resolve => setTimeout(resolve, 800));
    setCart((prevCart:any) => {
      
      if (forceRemove) {
        return prevCart.filter((item:any) => 
          !(item.id === productId && 
            item.selectedSize === size && 
            item.productType === productType && item.productImage)
        );
      }
      
      return prevCart.map((item:any)=> {
        if (item.id === productId && 
            item.selectedSize === size && 
            item.productType === productType) {
          return {
            ...item,
            quantity: item.quantity > 1 ? item.quantity - 1 : 1
          };
        }
        return item;
      });
    });
    setIsLoading(false);

  };
  const subtotal = cart.reduce(
    (sum:any, item:any) => (sum + item.price * item.quantity),
    0
  );

  const applyDiscount = () => {subtotal - (subtotal * discount)}

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('cart');
  };

  const getCartSize = cart.reduce(
    (sum:number, item:CartItem) => sum + item.quantity, 0
  );

 
  return (
    <CartContext.Provider value={{ getCartSize, cart, status, addToCart, removeFromCart,discount, setDiscount, applyDiscount, subtotal, isItemInCart, isLoading, setStatus, setIsLoading, clearCart}}>
      {isLoading && <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
    <Spinner />
  </div>}
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}