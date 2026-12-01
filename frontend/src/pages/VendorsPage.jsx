import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Truck,
  DollarSign,
  History,
  MapPin,
  Navigation,
  Crosshair,
  Play,
  Square,
  Radio,
  Clock,
  Plus,
  Bike,
} from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { LiveDeliveryMap } from '../components/maps/LiveDeliveryMap.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function VendorsPage() {
  const queryClient = useQueryClient();

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);

  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK_TRANSFER');
  const [payNote, setPayNote] = useState('');

  const [newVendor, setNewVendor] = useState({
    name: '',
    supplyType: '',
    phone: '',
    address: '',
    lat: '40.7258',
    lng: '-74.0035',
  });

  const [recenterSignal, setRecenterSignal] = useState(0);
  const [isLiveGpsStreaming, setIsLiveGpsStreaming] = useState(false);
  const [isSimulatingRoute, setIsSimulatingRoute] = useState(false);
  const watchIdRef = useRef(null);

  const { data: vendors = [], isLoading: loadingVendors } = useQuery({
    queryKey: ['vendors'],
    queryFn: financeApi.getVendors,
  });

  const { data: tracking, isLoading: loadingTracking } = useQuery({
    queryKey: ['liveTracking'],
    queryFn: financeApi.getLiveTracking,
    refetchInterval: 15000,
  });

  const activeDriver = tracking?.drivers?.[0] || null;
  const cafeHub = tracking?.cafeHub || {
    name: 'Café Luxe Flagship',
    address: '142 Mercer St, SoHo',
    coordinates: [-73.9982, 40.7224],
  };

  const updateGpsMutation = useMutation({
    mutationFn: ({ driverId, payload }) => financeApi.updateDriverLocation(driverId, payload),
    onSuccess: (updatedDriver) => {
      queryClient.setQueryData(['liveTracking'], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          drivers: (prev.drivers || []).map((d) =>
            d._id === updatedDriver._id ? { ...d, ...updatedDriver } : d
          ),
        };
      });
    },
  });

  const payVendorMutation = useMutation({
    mutationFn: ({ id, payload }) => financeApi.payVendor(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['liveTracking'] });
      setIsPayOpen(false);
      setPayAmount('');
      setPayNote('');
      toast.success(`Payment recorded for ${updated.name}`, {
        description: `Remaining Baaki balance: $${updated.balanceDue?.toFixed(2)}`,
      });
    },
  });

  const createVendorMutation = useMutation({
    mutationFn: (payload) => financeApi.createVendor(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['liveTracking'] });
      setIsAddVendorOpen(false);
      setNewVendor({
        name: '',
        supplyType: '',
        phone: '',
        address: '',
        lat: '40.7258',
        lng: '-74.0035',
      });
      toast.success('Supplier added with MongoDB 2dsphere coordinates');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add vendor'),
  });

  // Live Browser Geolocation Streaming -> Saves GeoJSON Point to MongoDB & broadcasts via Socket.IO
  useEffect(() => {
    if (!isLiveGpsStreaming || !activeDriver?._id) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!navigator.geolocation) {
      toast.error('Browser geolocation is not supported on this device');
      setIsLiveGpsStreaming(false);
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const speedKmh = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 24;
        updateGpsMutation.mutate({
          driverId: activeDriver._id,
          payload: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speedKmh,
            heading: pos.coords.heading ?? activeDriver.heading ?? 90,
            status: 'EN_ROUTE',
          },
        });
      },
      (err) => {
        toast.error(`GPS Error: ${err.message}`);
        setIsLiveGpsStreaming(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isLiveGpsStreaming, activeDriver?._id]);

  // Smooth Live Route Simulator (Moves driver step-by-step toward Café Hub in MongoDB + Socket.IO)
  useEffect(() => {
    if (!isSimulatingRoute || !activeDriver?._id) return;

    const timer = setInterval(() => {
      const coords = activeDriver.location?.coordinates;
      const hub = cafeHub.coordinates;
      if (!coords || !hub) return;

      const dLng = hub[0] - coords[0];
      const dLat = hub[1] - coords[1];
      const remaining = Math.hypot(dLng, dLat);

      if (remaining < 0.00045) {
        // Reached Café -> loop back to active vendor to keep testing smoothly
        const vendor = tracking?.vendors?.find((v) => v._id === activeDriver.activeVendorId) || tracking?.vendors?.[0];
        const resetPt = vendor?.location?.coordinates || [-74.0068, 40.7268];
        updateGpsMutation.mutate({
          driverId: activeDriver._id,
          payload: {
            lng: resetPt[0],
            lat: resetPt[1],
            status: 'AT_VENDOR',
            speedKmh: 0,
            resetTrail: true,
          },
        });
        toast.info(`${activeDriver.vehicleCode} arrived at ${cafeHub.name} — starting next pickup run`);
        return;
      }

      const stepFraction = 0.22;
      const nextLng = Number((coords[0] + dLng * stepFraction).toFixed(6));
      const nextLat = Number((coords[1] + dLat * stepFraction).toFixed(6));

      updateGpsMutation.mutate({
        driverId: activeDriver._id,
        payload: {
          lng: nextLng,
          lat: nextLat,
          speedKmh: 28,
          status: 'EN_ROUTE',
        },
      });
    }, 2500);

    return () => clearInterval(timer);
  }, [isSimulatingRoute, activeDriver, cafeHub, tracking?.vendors]);

  const handleDispatchFromVendor = (vendorId) => {
    if (!activeDriver?._id) return;
    const vendor = (tracking?.vendors || vendors).find((v) => v._id === vendorId);
    const start = vendor?.location?.coordinates || [-74.0068, 40.7268];
    updateGpsMutation.mutate(
      {
        driverId: activeDriver._id,
        payload: {
          lng: start[0],
          lat: start[1],
          activeVendorId: vendorId,
          status: 'AT_VENDOR',
          speedKmh: 0,
          resetTrail: true,
        },
      },
      {
        onSuccess: () => {
          toast.success(`Dispatched ${activeDriver.vehicleCode} to ${vendor?.name}`);
          setRecenterSignal((s) => s + 1);
        },
      }
    );
  };

  const handlePay = () => {
    if (!payAmount || Number(payAmount) <= 0) return toast.error('Enter a valid amount');
    payVendorMutation.mutate({
      id: selectedVendor._id,
      payload: {
        amount: Number(payAmount),
        method: payMethod,
        note: payNote,
      },
    });
  };

  const handleAddVendor = () => {
    if (!newVendor.name || !newVendor.phone) return toast.error('Name and phone are required');
    createVendorMutation.mutate({
      name: newVendor.name,
      supplyType: newVendor.supplyType || 'General Supplies',
      phone: newVendor.phone,
      address: newVendor.address || 'Local Supply Hub',
      lat: Number(newVendor.lat),
      lng: Number(newVendor.lng),
    });
  };

  const totalDues = vendors.reduce((sum, v) => sum + (v.balanceDue || 0), 0);
  const lastFixTime = activeDriver?.lastGpsFix
    ? new Date(activeDriver.lastGpsFix).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '--:--';

  const distMeters = activeDriver?.geoDistanceMeters ?? activeDriver?.distanceToCafeMeters ?? 0;
  const distDisplay = distMeters >= 1000 ? `${(distMeters / 1000).toFixed(2)} km` : `${Math.round(distMeters)} m`;

  return (
    <DashboardShell>
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-amber-400" />
            Vendors & Live Rider GPS Tracking
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time MongoDB 2dsphere driver tracking, online dispatch map & supplier Baaki ledger
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-right">
            <span className="text-[10px] text-rose-300 uppercase font-bold block">Total Outstanding</span>
            <span className="text-lg font-black text-rose-400">${totalDues.toFixed(2)}</span>
          </div>
          <Button onClick={() => setIsAddVendorOpen(true)} size="sm" className="font-bold">
            <Plus className="w-4 h-4 mr-1" /> Add Vendor
          </Button>
        </div>
      </div>

      {/* Online Map + Live Driver Dispatch Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Left 2/3: Interactive Online Leaflet Map */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-3 border border-slate-800/80">
          {loadingTracking && !tracking ? (
            <div className="h-[360px] flex items-center justify-center text-slate-400 text-xs">
              Initializing online map & MongoDB 2dsphere geospatial feed...
            </div>
          ) : (
            <LiveDeliveryMap
              cafeHub={cafeHub}
              driver={activeDriver}
              vendors={tracking?.vendors || vendors}
              recenterSignal={recenterSignal}
              isLiveGps={isLiveGpsStreaming}
            />
          )}
        </div>

        {/* Right 1/3: Dispatch & Live Telemetry Card */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                    Dispatch Vehicle
                  </span>
                  <h3 className="text-lg font-black text-white">
                    {activeDriver?.vehicleCode || 'M-02'}
                  </h3>
                </div>
              </div>
              <Badge
                variant={
                  activeDriver?.status === 'DELIVERED'
                    ? 'emerald'
                    : activeDriver?.status === 'AT_VENDOR'
                    ? 'cyan'
                    : 'amber'
                }
              >
                {activeDriver?.status?.replace('_', ' ') || 'EN ROUTE'}
              </Badge>
            </div>

            <div className="space-y-2.5 text-xs mb-4">
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Rider</span>
                <span className="font-bold text-white">{activeDriver?.riderName || 'Rider 01'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">$geoNear Distance</span>
                <span className="font-extrabold text-amber-400">
                  {distDisplay} (~{activeDriver?.etaMinutes ?? 0} min ETA)
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Speed</span>
                <span className="font-semibold text-slate-200">{activeDriver?.speedKmh ?? 0} km/h</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Last GPS fix
                </span>
                <span className="font-mono text-emerald-400 font-bold">{lastFixTime}</span>
              </div>
            </div>

            {/* Dispatch Vendor Selector */}
            <div className="mb-4">
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Assign Pickup Origin
              </label>
              <select
                value={activeDriver?.activeVendorId || ''}
                onChange={(e) => handleDispatchFromVendor(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="" disabled>
                  Select supplier pickup...
                </option>
                {(tracking?.vendors || vendors).map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} {v.distanceMeters ? `(${(v.distanceMeters / 1000).toFixed(2)} km)` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Tracking Controls */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsSimulatingRoute(false);
                  setIsLiveGpsStreaming((v) => !v);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  isLiveGpsStreaming
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-glow-emerald'
                    : 'bg-slate-900 hover:bg-slate-800 text-emerald-400 border-emerald-500/30'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {isLiveGpsStreaming ? 'Stop GPS' : 'Live Device GPS'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsLiveGpsStreaming(false);
                  setIsSimulatingRoute((v) => !v);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  isSimulatingRoute
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-slate-900 hover:bg-slate-800 text-amber-400 border-amber-500/30'
                }`}
              >
                {isSimulatingRoute ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isSimulatingRoute ? 'Stop Demo' : 'Simulate Run'}
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRecenterSignal((s) => s + 1)}
              className="w-full font-bold"
            >
              <Crosshair className="w-3.5 h-3.5 mr-1.5" />
              Recenter Map
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width: Supplier Ledger Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-white">Supplier Ledger (Baaki)</h3>
            <p className="text-xs text-slate-400">
              Outstanding dues, MongoDB GeoJSON pickup distances & settlement history
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            <span>Hub: {cafeHub.address}</span>
          </div>
        </div>

        {loadingVendors ? (
          <div className="text-center py-12 text-slate-500 text-xs">Loading supplier accounts...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Supplier</th>
                  <th className="py-3 pr-4">Supply Category</th>
                  <th className="py-3 pr-4">$geoNear Distance</th>
                  <th className="py-3 pr-4">Balance Due</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {vendors.map((vendor) => {
                  const geoMatch = tracking?.vendors?.find((tv) => tv._id === vendor._id);
                  const vendorDist = geoMatch?.distanceMeters;

                  return (
                    <tr key={vendor._id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="font-extrabold text-white">{vendor.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {vendor.address || 'Local Supply Hub'} • {vendor.phone}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">{vendor.supplyType}</td>
                      <td className="py-3.5 pr-4 font-mono text-cyan-400">
                        {vendorDist ? `${(vendorDist / 1000).toFixed(2)} km` : 'Geo-indexed'}
                      </td>
                      <td className="py-3.5 pr-4 font-black text-rose-400">
                        ${(vendor.balanceDue || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={vendor.balanceDue > 0 ? 'rose' : 'emerald'} size="xs">
                          {vendor.balanceDue > 0 ? 'Due' : 'Cleared'}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVendor(vendor);
                            setIsLedgerOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
                        >
                          <History className="w-3.5 h-3.5" />
                          View Ledger
                        </button>
                        {vendor.balanceDue > 0 && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedVendor(vendor);
                              setPayAmount(vendor.balanceDue.toString());
                              setIsPayOpen(true);
                            }}
                          >
                            <DollarSign className="w-3.5 h-3.5 mr-1" />
                            Pay Vendor
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pay Vendor Modal */}
      <Modal
        isOpen={isPayOpen}
        onClose={() => setIsPayOpen(false)}
        title={`Settle Balance for ${selectedVendor?.name}`}
      >
        <div className="space-y-4">
          <Input
            label="Payment Amount ($)"
            type="number"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
          />
          <Select label="Payment Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
            <option value="BANK_TRANSFER">Bank Wire</option>
            <option value="CASH">Cash</option>
            <option value="CHEQUE">Corporate Cheque</option>
          </Select>
          <Input
            label="Reference Note"
            placeholder="Invoice # or voucher ref"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
          />
          <Button onClick={handlePay} loading={payVendorMutation.isPending} className="w-full font-bold py-3">
            Record Payment & Deduct Baaki
          </Button>
        </div>
      </Modal>

      {/* View Full Ledger Modal */}
      <Modal
        isOpen={isLedgerOpen}
        onClose={() => setIsLedgerOpen(false)}
        title={`Ledger History: ${selectedVendor?.name}`}
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Balance Due</span>
              <span className="text-base font-black text-rose-400">
                ${(selectedVendor?.balanceDue || 0).toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Total Settled</span>
              <span className="text-base font-black text-emerald-400">
                ${(selectedVendor?.totalPaid || 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {selectedVendor?.ledger?.length ? (
              [...selectedVendor.ledger].reverse().map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800"
                >
                  <div>
                    <span className="font-bold text-white block">
                      {entry.type === 'PURCHASE' ? 'Inventory Purchase' : 'Payment Settled'} ({entry.method})
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {entry.note || 'Ledger entry'} • {new Date(entry.date).toLocaleDateString()}
                    </span>
                  </div>
                  <span
                    className={`font-black ${
                      entry.type === 'PURCHASE' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {entry.type === 'PURCHASE' ? '+' : '-'}${entry.amount.toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-500 py-6">No ledger entries recorded</p>
            )}
          </div>
        </div>
      </Modal>

      {/* Add Vendor with GeoJSON Coordinates Modal */}
      <Modal
        isOpen={isAddVendorOpen}
        onClose={() => setIsAddVendorOpen(false)}
        title="Add New Supplier (GeoJSON Enabled)"
      >
        <div className="space-y-3">
          <Input
            label="Vendor Name"
            placeholder="e.g. Blue Ridge Roasters"
            value={newVendor.name}
            onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
          />
          <Input
            label="Supply Category"
            placeholder="Coffee Beans & Syrups"
            value={newVendor.supplyType}
            onChange={(e) => setNewVendor({ ...newVendor, supplyType: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              placeholder="+1 555-0144"
              value={newVendor.phone}
              onChange={(e) => setNewVendor({ ...newVendor, phone: e.target.value })}
            />
            <Input
              label="Street Address"
              placeholder="120 Crosby St"
              value={newVendor.address}
              onChange={(e) => setNewVendor({ ...newVendor, address: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Latitude"
              type="number"
              step="0.0001"
              value={newVendor.lat}
              onChange={(e) => setNewVendor({ ...newVendor, lat: e.target.value })}
            />
            <Input
              label="Longitude"
              type="number"
              step="0.0001"
              value={newVendor.lng}
              onChange={(e) => setNewVendor({ ...newVendor, lng: e.target.value })}
            />
          </div>
          <Button
            onClick={handleAddVendor}
            loading={createVendorMutation.isPending}
            className="w-full font-bold py-2.5"
          >
            Save Supplier to MongoDB
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
