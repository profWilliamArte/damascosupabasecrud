// src/components/Marcas.js
import { useState, useEffect, useRef } from 'react'

import { supabase } from '../../supabaseClient' // Ajusta la ruta según tu proyecto
import { DataTable } from 'primereact/datatable'
import { Column } from 'primereact/column'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { InputText } from 'primereact/inputtext'
import { Toast } from 'primereact/toast'

import { confirmDialog, ConfirmDialog } from 'primereact/confirmdialog'
import { classNames } from 'primereact/utils'



const Marcas = () => {
  const [marcas, setMarcas] = useState([])
  const [marcaDialog, setMarcaDialog] = useState(false)
  const [marcaActual, setMarcaActual] = useState({ id: null, nombre: '', idestatus: 1 })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [globalLoading, setGlobalLoading] = useState(false)
  const toast = useRef(null)
  const nombreInputRef = useRef(null)
  const [globalFilter, setGlobalFilter] = useState('');

  // 🔹 Cargar marcas
  const cargarMarcas = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('marcas')
        .select('id, nombre, idestatus')
        .order('id', { ascending: false })

      if (error) throw error
      setMarcas(data || [])
    } catch (err) {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudieron cargar las marcas.', life: 3000 })
    } finally {
      setLoading(false)
    }
  }

  // ➕ Abrir diálogo para NUEVA marca
  const abrirNuevo = () => {
    setMarcaActual({ id: null, nombre: '', idestatus: 1 })
    setSubmitted(false)
    setMarcaDialog(true)
  }

  // ✏️ Abrir diálogo para EDITAR marca
  const editarMarca = (marca) => {
    setMarcaActual({ ...marca })
    setSubmitted(false)
    setMarcaDialog(true)
  }

  // 💾 Guardar (crear o actualizar)
  const guardarMarca = async () => {
    setSubmitted(true)
    if (!marcaActual.nombre?.trim()) {
      toast.current?.show({ severity: 'warn', summary: 'Advertencia', detail: 'El nombre es obligatorio.', life: 2000 })
      return
    }

    setGlobalLoading(true)
    try {
      let error
      if (marcaActual.id) {
        // ✏️ Actualizar
        ({ error } = await supabase
          .from('marcas')
          .update({ nombre: marcaActual.nombre.trim(), idestatus: marcaActual.idestatus })
          .eq('id', marcaActual.id))
      } else {
        // ➕ Insertar
        ({ error } = await supabase
          .from('marcas')
          .insert({ nombre: marcaActual.nombre.trim(), idestatus: marcaActual.idestatus }))
      }

      if (error) throw error

      toast.current?.show({
        severity: 'success',
        summary: 'Éxito',
        detail: `Marca ${marcaActual.id ? 'actualizada' : 'creada'} correctamente.`,
        life: 2000
      })

      setMarcaDialog(false)
      cargarMarcas()
    } catch (err) {
      toast.current?.show({ severity: 'error', summary: 'Error', detail: err.message, life: 3000 })
    } finally {
      setGlobalLoading(false)
    }
  }

  // 🗑️ Eliminar marca
  const eliminarMarca = (marca) => {
    confirmDialog({
      message: `¿Está seguro de eliminar la marca '${marca.nombre}'?`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          const { error } = await supabase.from('marcas').delete().eq('id', marca.id)
          if (error) throw error
          cargarMarcas()
          toast.current?.show({ severity: 'success', summary: 'Eliminado', detail: 'Marca eliminada.', life: 2000 })
        } catch (err) {
          toast.current?.show({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar la marca.', life: 3000 })
        }
      }
    })
  }

  // 🎯 Enfocar input al abrir diálogo
  useEffect(() => {
    if (marcaDialog && nombreInputRef.current) {
      nombreInputRef.current.focus()
    }
  }, [marcaDialog])

  // 🔄 Cargar al inicio
  useEffect(() => {
    cargarMarcas()
  }, [])

  // 🖼️ Acciones (editar + eliminar)
  const accionesBodyTemplate = (rowData) => {
    return (
      <div className='flex gap-2 justify-content-center'>
        <Button
          icon='pi pi-pencil'
          className='p-button-warning p-button-sm'
          onClick={() => editarMarca(rowData)}
          tooltip='Editar'
          tooltipOptions={{ position: 'top' }}
        />
        <Button
          icon='pi pi-trash'
          className='p-button-danger p-button-sm'
          onClick={() => eliminarMarca(rowData)}
          tooltip='Eliminar'
          tooltipOptions={{ position: 'top' }}
        />
      </div>
    )
  }

  // 📝 Estatus como texto
  const estatusBodyTemplate = (rowData) => {
    return rowData.idestatus === 1 ? 'Activo' : 'Inactivo'
  }

  // ✅ Diálogo footer
  const dialogFooter = (
    <>
      <Button
        label='Cancelar'
        icon='pi pi-times'
        className='p-button-text'
        onClick={() => setMarcaDialog(false)}
        disabled={globalLoading}
      />
      <Button
        label='Guardar'
        icon='pi pi-check'
        className='p-button-success'
        onClick={guardarMarca}
        loading={globalLoading}
      />
    </>
  )

  return (
    <div className='card container '>
      <Toast ref={toast} />
      <ConfirmDialog />
      {/* encabezado */}

      {/* Fila 1: Título y botón "Nueva Marca" */}
      <div className="d-flex justify-content-end align-items-center py-3 px-3">
      
        <Button
          label="Nueva Marca"
          icon="pi pi-plus"
          className="btn btn-outline-warning btn-sm"
          onClick={abrirNuevo}
        />
      </div>

      {/* Fila 2: Solo la barra de búsqueda (lupa + input) */}
      <div className="d-flex justify-content-between pb-3 px-3">
          <h4 className="mb-0">Marcas</h4>
        <div className="d-flex align-items-center">
          <i className="pi pi-search text-muted me-2" style={{ fontSize: '1.1rem' }}></i>
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Buscar marca..."
            className="p-inputtext-sm w-full"
            style={{ padding: '0.5rem' }}
          />
        </div>
      </div>




      {/* Tabla */}
      <div className='card'>
        <DataTable
          value={marcas}
          loading={loading}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25]}
          tableStyle={{ minWidth: '30rem' }}
          emptyMessage='No hay marcas registradas.'
          globalFilter={globalFilter}
          globalFilterFields={['nombre']}
        >
          <Column field='id' header='ID' style={{ width: '80px' }} />
          <Column field='nombre' header='Nombre' sortable />
          <Column
            field='idestatus'
            header='Estatus'
            body={estatusBodyTemplate}
            style={{ width: '120px' }}
          />
          <Column
            header='Acciones'
            body={accionesBodyTemplate}
            style={{ width: '140px', textAlign: 'center' }}
          />
        </DataTable>
      </div>

      {/* Diálogo para crear/editar */}
      <Dialog
        visible={marcaDialog}
        style={{ width: '450px' }}
        header={marcaActual.id ? 'Editar Marca' : 'Nueva Marca'}
        modal
        className='p-fluid'
        footer={dialogFooter}
        onHide={() => setMarcaDialog(false)}
      >
        <div className='field'>
          <label htmlFor='nombre'>Nombre *</label>
          <InputText
            id='nombre'
            ref={nombreInputRef}
            value={marcaActual.nombre}
            onChange={(e) => setMarcaActual({ ...marcaActual, nombre: e.target.value })}
            className={classNames({ 'p-invalid': submitted && !marcaActual.nombre?.trim() })}
            autoFocus
          />
          {submitted && !marcaActual.nombre?.trim() && (
            <small className='p-error'>El nombre es obligatorio.</small>
          )}
        </div>

        <div className='field'>
          <label>Estatus</label>
          <div className='flex align-items-center'>
            <div className='flex align-items-center mr-4'>
              <label htmlFor='estatus-activo' className='mr-4 me-1'>Activo </label>
              <input
                type='radio'
                id='estatus-activo'
                name='estatus'
                value={1}
                checked={marcaActual.idestatus === 1}
                onChange={(e) => setMarcaActual({ ...marcaActual, idestatus: Number(e.target.value) })}
              />
            </div>
            <div className='flex align-items-center'>
              <label htmlFor='estatus-inactivo' className='mr-4 me-1'>Inactivo </label>
              <input
                type='radio'
                id='estatus-inactivo'
                name='estatus'
                value={2}
                checked={marcaActual.idestatus === 2}
                onChange={(e) => setMarcaActual({ ...marcaActual, idestatus: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

export default Marcas