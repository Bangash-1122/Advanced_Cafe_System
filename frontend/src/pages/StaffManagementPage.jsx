import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Users, CalendarCheck, DollarSign, CheckCircle2 } from 'lucide-react';
import { staffApi } from '../api/staff.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function StaffManagementPage() {
  const queryClient = useQueryClient();
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isAdvanceOpen, setIsAdvanceOpen] = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState('PRESENT');
  const [advanceAmount, setAdvanceAmount] = useState('');

  const { data: staffList = [], isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: staffApi.getStaff,
  });

  const markAttendanceMutation = useMutation({
    mutationFn: ({ id, payload }) => staffApi.markAttendance(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setIsAttendanceOpen(false);
      toast.success('Attendance marked successfully');
    },
  });

  const addAdvanceMutation = useMutation({
    mutationFn: ({ id, amount }) => staffApi.addAdvance(id, amount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setIsAdvanceOpen(false);
      setAdvanceAmount('');
      toast.success('Salary advance recorded');
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: (id) => staffApi.markPayrollPaid(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      toast.success('Net monthly salary marked as disbursed');
    },
  });

  const handleMarkAttendance = () => {
    markAttendanceMutation.mutate({
      id: selectedStaff._id,
      payload: { status: attendanceStatus },
    });
  };

  const handleAddAdvance = () => {
    if (!advanceAmount || Number(advanceAmount) <= 0) return toast.error('Enter valid amount');
    addAdvanceMutation.mutate({
      id: selectedStaff._id,
      amount: Number(advanceAmount),
    });
  };

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-amber-400" />
            Staff Attendance & Net Payroll
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Track shifts, daily attendance status, salary advances, and net payouts
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Loading staff records...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffList.map((st) => {
            const netSalary = Math.max(0, st.monthlySalary - (st.advancesTaken || 0));

            return (
              <div key={st._id} className="glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-base font-extrabold text-white">{st.fullName}</h4>
                      <Badge variant="amber" size="xs">{st.role}</Badge>
                    </div>
                    <span className="text-[10px] text-slate-400">{st.shift}</span>
                  </div>

                  <div className="space-y-2 text-xs py-3 border-y border-slate-800/80 my-3">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Base Salary:</span>
                      <span className="font-bold text-white">${st.monthlySalary.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Advances Taken:</span>
                      <span className="font-bold text-rose-400">-${(st.advancesTaken || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-slate-800">
                      <span className="text-slate-300">Net Due:</span>
                      <span className="text-emerald-400">${netSalary.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Attendance Log snippet */}
                  <div className="text-[11px] text-slate-400">
                    <span>Logged Records: {st.attendance?.length || 0} days</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 mt-4 flex gap-2">
                  <Button
                    onClick={() => {
                      setSelectedStaff(st);
                      setIsAttendanceOpen(true);
                    }}
                    size="sm"
                    variant="secondary"
                    className="flex-1 text-xs font-bold"
                  >
                    <CalendarCheck className="w-3.5 h-3.5 mr-1" /> Attendance
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedStaff(st);
                      setIsAdvanceOpen(true);
                    }}
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs font-bold"
                  >
                    <DollarSign className="w-3.5 h-3.5 mr-1" /> Advance
                  </Button>
                  <Button
                    onClick={() => markPaidMutation.mutate(st._id)}
                    size="sm"
                    variant="emerald"
                    className="text-xs font-bold px-2.5"
                    title="Mark month paid"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Attendance Modal */}
      <Modal isOpen={isAttendanceOpen} onClose={() => setIsAttendanceOpen(false)} title={`Attendance: ${selectedStaff?.fullName}`}>
        <div className="space-y-4">
          <Select label="Attendance Status" value={attendanceStatus} onChange={(e) => setAttendanceStatus(e.target.value)}>
            <option value="PRESENT">Present (Full Day)</option>
            <option value="LATE">Late Check-in</option>
            <option value="HALF_DAY">Half Day Shift</option>
            <option value="LEAVE">Leave / Absence</option>
          </Select>
          <Button onClick={handleMarkAttendance} loading={markAttendanceMutation.isPending} className="w-full font-bold py-3">
            Save Today's Attendance
          </Button>
        </div>
      </Modal>

      {/* Salary Advance Modal */}
      <Modal isOpen={isAdvanceOpen} onClose={() => setIsAdvanceOpen(false)} title={`Issue Advance: ${selectedStaff?.fullName}`}>
        <div className="space-y-4">
          <Input label="Advance Amount ($)" type="number" placeholder="e.g., 200" value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} />
          <Button onClick={handleAddAdvance} loading={addAdvanceMutation.isPending} className="w-full font-bold py-3">
            Deduct from Next Paycheck
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
