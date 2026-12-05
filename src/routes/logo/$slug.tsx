import { createFileRoute } from '@tanstack/react-router'
import {ItemInfo} from '../../components/ui/productinfo'
import {logos} from '@/siteinfo/logos'

export const Route = createFileRoute('/logo/$slug')({
  component: RouteComponent,
})

function RouteComponent() {
    const {slug} = Route.useParams();

  return <ItemInfo list = {logos} slug = {slug}></ItemInfo> 
}
