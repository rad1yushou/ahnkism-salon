import type {Metadata} from 'next';
import {requireViewPermission} from '@/lib/admin/permissions';
import ProductsEditor from '@/components/products/ProductsEditor';
import '@/components/products/products.css';
export const metadata:Metadata={title:'商品管理'};
export default async function Page(){await requireViewPermission('products');return <ProductsEditor/>;}
