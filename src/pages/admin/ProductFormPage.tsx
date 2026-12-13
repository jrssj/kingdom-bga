import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Card, ErrorBox, PageHeader } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { Checkbox, SelectField, TextArea, TextField } from '../../components/ui/Field'
import { Icon } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { logError, userMessage } from '../../lib/errors'
import { formatCOP } from '../../lib/format'
import { validateImage } from '../../lib/images'
import { slugify } from '../../lib/text'
import { fieldErrors, productSchema } from '../../lib/validation'
import {
  adjustStock,
  createProduct,
  createVariant,
  deleteProductImage,
  getProduct,
  listAllCategories,
  listColors,
  listSizes,
  updateProduct,
  updateProductImage,
  updateVariant,
  uploadProductImage,
  type AdminProductDetail,
} from '../../services/admin'
import type { ProductStatus, Row } from '../../types/domain'

interface ImageItem {
  key: string
  existing?: Row<'product_images'>
  file?: File
  preview: string
  alt: string
  colorId: string | null
}

interface VariantDraft {
  sizeId: string
  colorId: string
  existing?: Row<'product_variants'>
  stock: string
  threshold: string
}

const vkey = (sizeId: string, colorId: string) => `${sizeId}:${colorId}`
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 9)
const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16)
}

export default function ProductFormPage() {
  const { id } = useParams()
  const isNew = !id
  const product = useAsync(() => (id ? getProduct(id) : Promise.resolve(null)), [id])
  const categories = useAsync(listAllCategories, [])
  const sizes = useAsync(listSizes, [])
  const colors = useAsync(listColors, [])

  if (product.error) return <ErrorBox message={userMessage(product.error, 'No pudimos cargar el producto.')} onRetry={product.reload} />
  if (product.loading || categories.loading || sizes.loading || colors.loading) return <PageLoader />
  if (!isNew && !product.data) return <ErrorBox message="El producto no existe." />

  return (
    <ProductForm
      key={product.data?.id ?? 'new'}
      product={product.data ?? null}
      categories={categories.data ?? []}
      sizes={sizes.data ?? []}
      colors={colors.data ?? []}
      onSaved={product.reload}
    />
  )
}

function ProductForm({
  product,
  categories,
  sizes,
  colors,
  onSaved,
}: {
  product: AdminProductDetail | null
  categories: Row<'categories'>[]
  sizes: Row<'sizes'>[]
  colors: Row<'colors'>[]
  onSaved: () => void
}) {
  const navigate = useNavigate()
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [slugTouched, setSlugTouched] = useState(Boolean(product))

  const [v, setV] = useState({
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price) : '',
    compare_at_price: product?.compare_at_price ? String(product.compare_at_price) : '',
    category_id: product?.category_id ?? '',
    subcategory_id: product?.subcategory_id ?? '',
    status: (product?.status ?? 'draft') as ProductStatus,
    is_featured: product?.is_featured ?? false,
    is_new: product?.is_new ?? true,
    is_on_sale: product?.is_on_sale ?? false,
    published_at: toLocalInput(product?.published_at ?? null),
    seo_title: product?.seo_title ?? '',
    seo_description: product?.seo_description ?? '',
  })
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: value }))
    setErrors(({ [k as string]: _r, ...rest }) => rest)
  }

  // ---------------------------------------------------------------- Fotos
  const [images, setImages] = useState<ImageItem[]>(() =>
    (product?.product_images ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({ key: img.id, existing: img, preview: img.url, alt: img.alt, colorId: img.color_id })),
  )
  const [removedImages, setRemovedImages] = useState<Row<'product_images'>[]>([])
  useEffect(() => () => images.forEach((i) => i.file && URL.revokeObjectURL(i.preview)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const addFiles = async (files: FileList | null) => {
    if (!files) return
    const accepted: ImageItem[] = []
    for (const file of Array.from(files).slice(0, 12)) {
      const problem = await validateImage(file)
      if (problem) {
        toast.error(problem)
        continue
      }
      accepted.push({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file), alt: v.name, colorId: null })
    }
    if (images.length + accepted.length > 12) toast.info('Máximo 12 fotos por producto.')
    setImages((list) => [...list, ...accepted].slice(0, 12))
    if (fileInput.current) fileInput.current.value = ''
  }
  const moveImage = (i: number, d: -1 | 1) =>
    setImages((list) => {
      const next = [...list]
      const j = i + d
      if (j < 0 || j >= next.length) return list
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  const removeImage = (item: ImageItem) => {
    if (item.existing) setRemovedImages((r) => [...r, item.existing!])
    if (item.file) URL.revokeObjectURL(item.preview)
    setImages((list) => list.filter((i) => i.key !== item.key))
  }

  // ---------------------------------------------------------------- Variantes
  const existingVariants = product?.product_variants ?? []
  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => [...new Set(existingVariants.filter((x) => x.is_active).map((x) => x.size_id))])
  const [selectedColors, setSelectedColors] = useState<string[]>(() => [...new Set(existingVariants.filter((x) => x.is_active).map((x) => x.color_id))])
  const [drafts, setDrafts] = useState<Record<string, VariantDraft>>(() =>
    Object.fromEntries(
      existingVariants.map((x) => [
        vkey(x.size_id, x.color_id),
        { sizeId: x.size_id, colorId: x.color_id, existing: x, stock: String(x.stock), threshold: x.low_stock_threshold?.toString() ?? '' },
      ]),
    ),
  )
  const matrix = useMemo(() => {
    const rows: VariantDraft[] = []
    for (const c of colors.filter((c) => selectedColors.includes(c.id))) {
      for (const s of sizes.filter((s) => selectedSizes.includes(s.id))) {
        rows.push(drafts[vkey(s.id, c.id)] ?? { sizeId: s.id, colorId: c.id, stock: '0', threshold: '' })
      }
    }
    return rows
  }, [colors, sizes, selectedColors, selectedSizes, drafts])
  const setDraft = (row: VariantDraft, patch: Partial<VariantDraft>) =>
    setDrafts((d) => ({ ...d, [vkey(row.sizeId, row.colorId)]: { ...row, ...patch } }))
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  const totalStock = matrix.reduce((s, r) => s + (Number.parseInt(r.stock || '0', 10) || 0), 0)

  const parents = categories.filter((c) => !c.parent_id)
  const subcats = categories.filter((c) => c.parent_id && c.parent_id === v.category_id)
  const sizeName = (sid: string) => sizes.find((s) => s.id === sid)?.name ?? ''
  const color = (cid: string) => colors.find((c) => c.id === cid)

  // ---------------------------------------------------------------- Guardar
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const parsed = productSchema.safeParse({
      name: v.name,
      slug: v.slug,
      description: v.description,
      price: v.price === '' ? Number.NaN : Number(v.price),
      compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
      category_id: v.category_id || null,
      subcategory_id: v.subcategory_id || null,
      status: v.status,
      is_featured: v.is_featured,
      is_new: v.is_new,
      is_on_sale: v.is_on_sale,
      published_at: v.published_at ? new Date(v.published_at).toISOString() : null,
      seo_title: v.seo_title,
      seo_description: v.seo_description,
    })
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error)
      setErrors(errs)
      toast.error('Revisa los campos marcados.')
      return
    }
    const badStock = matrix.find((r) => r.stock === '' || Number(r.stock) < 0)
    if (badStock) {
      toast.error('Escribe una cantidad válida (0 o más) para cada talla y color.')
      return
    }

    setSaving(true)
    try {
      const values = {
        ...parsed.data,
        seo_title: parsed.data.seo_title || null,
        seo_description: parsed.data.seo_description || null,
      }
      const saved = product ? await updateProduct(product.id, values) : await createProduct(values)
      if (!saved) throw new Error('No se recibió el producto guardado.')
      const productId = saved.id

      // Variantes: crear nuevas, ajustar stock con trazabilidad, desactivar las quitadas.
      const selectedKeys = new Set(matrix.map((r) => vkey(r.sizeId, r.colorId)))
      for (const row of matrix) {
        const stock = Number.parseInt(row.stock, 10) || 0
        const threshold = row.threshold === '' ? null : Number.parseInt(row.threshold, 10)
        if (row.existing) {
          if (!row.existing.is_active || row.existing.low_stock_threshold !== threshold) {
            await updateVariant(row.existing.id, { is_active: true, low_stock_threshold: threshold })
          }
          if (row.existing.stock !== stock) {
            await adjustStock(row.existing.id, 'set', stock, 'adjustment', 'Edición desde la ficha del producto')
          }
        } else {
          await createVariant({ product_id: productId, size_id: row.sizeId, color_id: row.colorId, stock, low_stock_threshold: threshold })
        }
      }
      for (const ex of existingVariants) {
        if (ex.is_active && !selectedKeys.has(vkey(ex.size_id, ex.color_id))) await updateVariant(ex.id, { is_active: false })
      }

      // Fotos: eliminar, actualizar orden/datos y subir nuevas.
      for (const img of removedImages) await deleteProductImage(img)
      let failedUploads = 0
      for (const [index, item] of images.entries()) {
        if (item.existing) {
          if (item.existing.sort_order !== index || item.existing.alt !== item.alt || item.existing.color_id !== item.colorId) {
            await updateProductImage(item.existing.id, { sort_order: index, alt: item.alt.slice(0, 200), color_id: item.colorId })
          }
        } else if (item.file) {
          try {
            await uploadProductImage(productId, item.file, index, item.alt || parsed.data.name, item.colorId)
          } catch (err) {
            failedUploads++
            logError('upload', err)
            toast.error(userMessage(err, `No se pudo subir «${item.file.name}».`))
          }
        }
      }

      toast.success(product ? 'Cambios guardados.' : 'Producto creado.')
      if (failedUploads) toast.info(`${failedUploads} foto(s) no se subieron. Puedes intentarlo de nuevo.`)
      if (!product) navigate(`/admin/productos/${productId}`, { replace: true })
      else onSaved()
    } catch (err) {
      logError('product.save', err)
      setServerError(userMessage(err, 'No se pudo guardar el producto.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <PageHeader
        title={product ? `Editar: ${product.name}` : 'Nuevo producto'}
        description={<Link to="/admin/productos" className="hover:underline">← Volver a productos</Link>}
        actions={
          <>
            {product?.status === 'active' && (
              <a href={`/producto/${product.slug}`} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold hover:bg-ink/5">
                <Icon name="eye" size={18} /> Ver en la tienda
              </a>
            )}
            <Button type="submit" loading={saving}>
              {product ? 'Guardar cambios' : 'Crear producto'}
            </Button>
          </>
        }
      />
      {serverError && <div className="mb-5"><ErrorBox message={serverError} /></div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Información">
            <div className="space-y-4">
              <TextField
                label="Nombre"
                required
                maxLength={120}
                value={v.name}
                error={errors.name}
                onChange={(e) => {
                  set('name', e.target.value)
                  if (!slugTouched) set('slug', slugify(e.target.value))
                }}
              />
              <TextField
                label="Dirección web (URL)"
                required
                maxLength={140}
                value={v.slug}
                error={errors.slug}
                hint={`Se verá así: /producto/${v.slug || 'nombre-del-producto'}`}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug', slugify(e.target.value))
                }}
              />
              <TextArea label="Descripción" rows={6} maxLength={5000} value={v.description} error={errors.description} onChange={(e) => set('description', e.target.value)} hint="Materiales, ajuste, cuidados. Se muestra en la ficha del producto." />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField label="Categoría" value={v.category_id} onChange={(e) => { set('category_id', e.target.value); set('subcategory_id', '') }}>
                  <option value="">Sin categoría</option>
                  {parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </SelectField>
                <SelectField label="Subcategoría" value={v.subcategory_id} onChange={(e) => set('subcategory_id', e.target.value)} disabled={!subcats.length}>
                  <option value="">{subcats.length ? 'Ninguna' : 'Sin subcategorías'}</option>
                  {subcats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </SelectField>
              </div>
              {!categories.length && (
                <p className="text-sm text-graphite">
                  Aún no hay categorías. <Link to="/admin/categorias" className="font-semibold text-royal underline">Crear categorías</Link>
                </p>
              )}
            </div>
          </Card>

          <Card title="Fotos">
            <p className="mb-4 text-sm text-graphite">
              JPG, PNG, WebP o AVIF de hasta 10 MB. Se optimizan automáticamente. La primera foto es la principal; usa las flechas para
              ordenar. Puedes asociar una foto a un color para mostrarla cuando el cliente lo elija.
            </p>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((img, i) => (
                <li key={img.key} className="rounded-lg border border-line p-2">
                  <div className="relative aspect-[4/5] overflow-hidden rounded bg-paper">
                    <img src={img.preview} alt={img.alt} className="size-full object-cover" />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Principal</span>}
                    {img.file && <span className="absolute right-1.5 top-1.5 rounded bg-royal px-1.5 py-0.5 text-[10px] font-bold text-white">Sin guardar</span>}
                  </div>
                  <input
                    value={img.alt}
                    maxLength={200}
                    onChange={(e) => setImages((list) => list.map((x) => (x.key === img.key ? { ...x, alt: e.target.value } : x)))}
                    placeholder="Descripción de la foto"
                    aria-label={`Descripción de la foto ${i + 1}`}
                    className="mt-2 h-8 w-full rounded border border-line px-2 text-xs"
                  />
                  <select
                    value={img.colorId ?? ''}
                    onChange={(e) => setImages((list) => list.map((x) => (x.key === img.key ? { ...x, colorId: e.target.value || null } : x)))}
                    aria-label={`Color de la foto ${i + 1}`}
                    className="mt-1.5 h-8 w-full rounded border border-line bg-white px-1 text-xs"
                  >
                    <option value="">Todos los colores</option>
                    {colors.filter((c) => selectedColors.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <div className="mt-1.5 flex justify-between">
                    <span className="flex">
                      <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} className="rounded p-1 hover:bg-ink/5 disabled:opacity-30" aria-label="Mover antes">
                        <Icon name="chevronLeft" size={16} />
                      </button>
                      <button type="button" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} className="rounded p-1 hover:bg-ink/5 disabled:opacity-30" aria-label="Mover después">
                        <Icon name="chevronRight" size={16} />
                      </button>
                    </span>
                    <button type="button" onClick={() => removeImage(img)} className="rounded p-1 text-danger hover:bg-danger-soft" aria-label={`Quitar foto ${i + 1}`}>
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </li>
              ))}
              {images.length < 12 && (
                <li>
                  <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line text-sm text-graphite hover:border-royal hover:text-royal">
                    <Icon name="upload" size={24} />
                    Agregar fotos
                    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
                  </label>
                </li>
              )}
            </ul>
          </Card>

          <Card title="Tallas, colores e inventario">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Tallas</legend>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button key={s.id} type="button" aria-pressed={selectedSizes.includes(s.id)} onClick={() => setSelectedSizes((l) => toggle(l, s.id))}
                      className={`h-9 min-w-10 rounded-md border px-3 text-sm font-semibold ${selectedSizes.includes(s.id) ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}>
                      {s.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Colores</legend>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button key={c.id} type="button" aria-pressed={selectedColors.includes(c.id)} onClick={() => setSelectedColors((l) => toggle(l, c.id))}
                      className={`flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium ${selectedColors.includes(c.id) ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}>
                      <span className="size-3.5 rounded-full ring-1 ring-black/20" style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
            {(!sizes.length || !colors.length) && (
              <p className="mt-4 text-sm text-graphite">
                Primero crea tallas y colores en <Link to="/admin/tallas-y-colores" className="font-semibold text-royal underline">Tallas y colores</Link>.
              </p>
            )}
            {matrix.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-graphite">
                      <th className="pb-2 font-semibold">Color</th>
                      <th className="pb-2 font-semibold">Talla</th>
                      <th className="pb-2 font-semibold">Unidades</th>
                      <th className="pb-2 font-semibold">Alerta de stock bajo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((row) => {
                      const c = color(row.colorId)
                      const changed = row.existing && String(row.existing.stock) !== row.stock
                      return (
                        <tr key={vkey(row.sizeId, row.colorId)} className="border-t border-line">
                          <td className="py-2">
                            <span className="flex items-center gap-2">
                              <span className="size-3.5 rounded-full ring-1 ring-black/20" style={{ backgroundColor: c?.hex }} /> {c?.name}
                            </span>
                          </td>
                          <td className="py-2 font-semibold">{sizeName(row.sizeId)}</td>
                          <td className="py-2">
                            <input
                              inputMode="numeric"
                              value={row.stock}
                              onChange={(e) => setDraft(row, { stock: digits(e.target.value) })}
                              aria-label={`Unidades de talla ${sizeName(row.sizeId)} color ${c?.name}`}
                              className="h-9 w-24 rounded-md border border-line px-2 tabular-nums"
                            />
                            {changed && <span className="ml-2 text-xs text-royal">antes {row.existing!.stock}</span>}
                          </td>
                          <td className="py-2">
                            <input
                              inputMode="numeric"
                              value={row.threshold}
                              placeholder="General"
                              onChange={(e) => setDraft(row, { threshold: digits(e.target.value).slice(0, 4) })}
                              aria-label={`Alerta de stock bajo para talla ${sizeName(row.sizeId)} color ${c?.name}`}
                              className="h-9 w-24 rounded-md border border-line px-2 tabular-nums"
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <p className="mt-3 text-sm text-graphite">
                  Total: <strong className="text-ink">{totalStock}</strong> unidades en {matrix.length} combinaciones. Los cambios de stock quedan registrados en el historial de inventario.
                </p>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Precio">
            <div className="space-y-4">
              <TextField label="Precio (COP)" required inputMode="numeric" value={v.price} error={errors.price} onChange={(e) => set('price', digits(e.target.value))} hint={v.price ? formatCOP(Number(v.price)) : 'Sin puntos ni decimales'} />
              <TextField label="Precio anterior (opcional)" inputMode="numeric" value={v.compare_at_price} error={errors.compare_at_price} onChange={(e) => set('compare_at_price', digits(e.target.value))} hint="Si lo llenas, se muestra tachado y el producto aparece como oferta." />
            </div>
          </Card>
          <Card title="Publicación">
            <div className="space-y-4">
              <SelectField label="Estado" value={v.status} onChange={(e) => set('status', e.target.value as ProductStatus)}>
                <option value="draft">Borrador (no visible)</option>
                <option value="active">Publicado</option>
                <option value="disabled">Deshabilitado (no visible)</option>
              </SelectField>
              <TextField label="Fecha de publicación" type="datetime-local" value={v.published_at} onChange={(e) => set('published_at', e.target.value)} hint="Vacío = se publica en cuanto lo actives. Una fecha futura lo programa." />
              {v.status === 'active' && images.length === 0 && <p className="text-sm text-warning">Recomendación: agrega al menos una foto antes de publicar.</p>}
              <Checkbox label="Nuevo" description="Aparece en «Lo nuevo»" checked={v.is_new} onChange={(x) => set('is_new', x)} />
              <Checkbox label="Destacado" description="Se muestra en la portada" checked={v.is_featured} onChange={(x) => set('is_featured', x)} />
              <Checkbox label="Oferta" description="Aparece en «Ofertas»" checked={v.is_on_sale} onChange={(x) => set('is_on_sale', x)} />
            </div>
          </Card>
          <Card title="Buscadores (SEO)">
            <div className="space-y-4">
              <TextField label="Título para Google" maxLength={70} value={v.seo_title} error={errors.seo_title} onChange={(e) => set('seo_title', e.target.value)} hint={`${v.seo_title.length}/70 · vacío = nombre del producto`} />
              <TextArea label="Descripción para Google" maxLength={170} rows={3} value={v.seo_description} error={errors.seo_description} onChange={(e) => set('seo_description', e.target.value)} hint={`${v.seo_description.length}/170`} />
            </div>
          </Card>
        </div>
      </div>
      <div className="sticky bottom-0 -mx-4 mt-8 flex justify-end gap-3 border-t border-line bg-[#f6f6f4]/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <Button variant="ghost" onClick={() => navigate('/admin/productos')} disabled={saving}>Cancelar</Button>
        <Button type="submit" loading={saving}>{product ? 'Guardar cambios' : 'Crear producto'}</Button>
      </div>
    </form>
  )
}
